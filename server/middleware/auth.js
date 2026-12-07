/**
 * auth.js - Authentication & Role-Based Access Control (RBAC) Middleware
 */

function extractToken(req) {
  const headerToken = req.headers['x-session-token'];
  if (headerToken) return String(headerToken).trim();

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function resolveSessionUser(db, req) {
  const token = extractToken(req);
  if (!token) return null;

  const sessions = db.getCollection('sessions') || {};
  const session = sessions[token];
  if (!session) return null;

  const employees = db.getCollection('employees') || [];
  const user = employees.find(e => e.id === session.userId);
  if (!user || user.status === 'Inactive') return null;

  return user;
}

function requireAuth(db) {
  return (req, res, next) => {
    const user = resolveSessionUser(db, req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Please sign in to access this resource.'
      });
    }
    req.user = user;
    next();
  };
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Authentication required.'
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Requires ${allowedRoles.join(' or ')} role.`
      });
    }
    next();
  };
}

function getManagedTeamIds(db, managerUser) {
  const employees = db.getCollection('employees') || [];
  const ids = new Set([managerUser.id]);
  employees.forEach(emp => {
    if (emp.managerId === managerUser.id) {
      ids.add(emp.id);
    }
  });
  return ids;
}

function isTeamMember(db, managerUser, targetEmployeeId) {
  if (!managerUser || !targetEmployeeId) return false;
  if (managerUser.role === 'Admin') return true;
  if (managerUser.id === targetEmployeeId) return true;
  if (managerUser.role !== 'Manager') return false;
  const target = db.getById('employees', targetEmployeeId);
  return Boolean(target && target.managerId === managerUser.id);
}

module.exports = {
  extractToken,
  resolveSessionUser,
  requireAuth,
  requireRole,
  getManagedTeamIds,
  isTeamMember
};
