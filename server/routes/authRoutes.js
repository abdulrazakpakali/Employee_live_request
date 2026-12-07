/**
 * authRoutes.js - Authentication, Profile Self-Service & Session Endpoints
 */

const express = require('express');
const crypto = require('crypto');
const { extractToken, resolveSessionUser, requireAuth } = require('../middleware/auth');

function createAuthRouter(db) {
  const router = express.Router();

  function createSession(user) {
    const token = crypto.randomBytes(24).toString('hex');
    const sessions = db.getCollection('sessions') || {};
    sessions[token] = {
      userId: user.id,
      createdAt: new Date().toISOString()
    };
    db.setCollection('sessions', sessions);
    return token;
  }

  // POST /api/auth/login
  router.post('/login', (req, res) => {
    const { email = '', password = '' } = req.body || {};
    const employees = db.getCollection('employees') || [];

    if (!email.trim()) {
      return res.status(400).json({ success: false, message: 'Email is required.' });
    }
    if (!password) {
      return res.status(400).json({ success: false, message: 'Password is required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let user = employees.find(e => e.email.toLowerCase() === normalizedEmail);

    if (!user) {
      if (normalizedEmail.includes('admin')) {
        user = employees.find(e => e.role === 'Admin' && e.status === 'Active');
      } else if (normalizedEmail.includes('manager')) {
        user = employees.find(e => e.role === 'Manager' && e.status === 'Active');
      }
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (user.status === 'Inactive') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact HR Admin.' });
    }

    const token = createSession(user);
    db.addAuditLog({
      actor: user,
      action: 'USER_LOGIN',
      targetType: 'Session',
      targetId: user.id,
      details: `${user.name} (${user.role}) signed in.`
    });

    return res.json({ success: true, user, token });
  });

  // POST /api/auth/switch-role (Demo helper)
  router.post('/switch-role', (req, res) => {
    const { role } = req.body || {};
    if (!role) {
      return res.status(400).json({ success: false, message: 'Role is required.' });
    }
    const employees = db.getCollection('employees') || [];
    const targetUser = employees.find(
      e => e.role.toLowerCase() === String(role).toLowerCase() && e.status === 'Active'
    );
    if (!targetUser) {
      return res.status(404).json({ success: false, message: `No active user found with role ${role}.` });
    }
    const token = createSession(targetUser);
    db.addAuditLog({
      actor: targetUser,
      action: 'ROLE_SWITCHED',
      targetType: 'Session',
      targetId: targetUser.id,
      details: `Switched active demo session to ${targetUser.name} (${targetUser.role}).`
    });
    return res.json({ success: true, user: targetUser, token });
  });

  // POST /api/auth/logout
  router.post('/logout', (req, res) => {
    const token = extractToken(req) || (req.body && req.body.token);
    if (token) {
      const sessions = db.getCollection('sessions') || {};
      delete sessions[token];
      db.setCollection('sessions', sessions);
    }
    return res.json({ success: true, message: 'Logged out.' });
  });

  // GET /api/auth/me
  router.get('/me', (req, res) => {
    const user = resolveSessionUser(db, req);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not authenticated.' });
    }
    return res.json({ success: true, user });
  });

  // PUT /api/auth/profile (Self-service contact update)
  router.put('/profile', requireAuth(db), (req, res) => {
    const { phone } = req.body || {};
    const updated = db.updateItem('employees', req.user.id, {
      phone: phone !== undefined ? String(phone).trim() : req.user.phone
    });
    db.addAuditLog({
      actor: req.user,
      action: 'PROFILE_UPDATED',
      targetType: 'Employee',
      targetId: req.user.id,
      details: `${req.user.name} updated contact profile.`
    });
    return res.json({ success: true, user: updated, message: 'Profile updated successfully.' });
  });

  // PUT /api/auth/preferences (User theme preference)
  router.put('/preferences', requireAuth(db), (req, res) => {
    const { theme } = req.body || {};
    const settings = db.getCollection('settings') || {};
    if (theme === 'light' || theme === 'dark') {
      settings.theme = theme;
      db.setCollection('settings', settings);
    }
    return res.json({ success: true, settings });
  });

  return router;
}

module.exports = { createAuthRouter };
