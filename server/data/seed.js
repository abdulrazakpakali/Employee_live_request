/**
 * seed.js - Initial dataset for ApexWorkforce Leave & Workforce Availability Platform
 */

function createSeedData() {
  const departments = [
    {
      id: 'dept_dev',
      name: 'Development & Engineering',
      code: 'ENG',
      head: 'Michael Chen',
      headId: 'EMP002',
      minStaffing: 6,
      description: 'Software development, infrastructure, QA and DevOps teams.'
    },
    {
      id: 'dept_hr',
      name: 'Human Resources',
      code: 'HR',
      head: 'David Miller',
      headId: 'EMP003',
      minStaffing: 2,
      description: 'Talent acquisition, employee welfare, compliance and training.'
    },
    {
      id: 'dept_mkt',
      name: 'Marketing & Sales',
      code: 'MKT',
      head: 'Sophia Ramirez',
      headId: 'EMP006',
      minStaffing: 2,
      description: 'Brand strategy, social media campaigns, and client outreach.'
    },
    {
      id: 'dept_des',
      name: 'Product & Design',
      code: 'PRD',
      head: 'Alex Carter',
      headId: 'EMP007',
      minStaffing: 2,
      description: 'UI/UX design, product management, and UX research.'
    }
  ];

  const leaveTypes = [
    {
      id: 'lt_casual',
      name: 'Casual Leave',
      code: 'CL',
      allowance: 8,
      isPaid: true,
      isActive: true,
      requiresDocument: false,
      color: '#20A779',
      bgColor: '#E8F7F2',
      icon: 'coffee',
      description: 'Short notice leave for urgent personal errands or events.'
    },
    {
      id: 'lt_sick',
      name: 'Sick Leave',
      code: 'SL',
      allowance: 12,
      isPaid: true,
      isActive: true,
      requiresDocument: true,
      color: '#E8A52A',
      bgColor: '#FEF7EA',
      icon: 'activity',
      description: 'Medical leave for illness, doctor visits, or recovery.'
    },
    {
      id: 'lt_earned',
      name: 'Earned Leave',
      code: 'EL',
      allowance: 15,
      isPaid: true,
      isActive: true,
      requiresDocument: false,
      color: '#0EA5E9',
      bgColor: '#E0F2FE',
      icon: 'briefcase',
      description: 'Accrued privilege leave earned through continuous service.'
    },
    {
      id: 'lt_annual',
      name: 'Paid Leave',
      code: 'PL',
      allowance: 24,
      isPaid: true,
      isActive: true,
      requiresDocument: false,
      color: '#347DBB',
      bgColor: '#EBF4FC',
      icon: 'palmtree',
      description: 'Standard paid annual vacation allowance for recreation and rest.'
    },
    {
      id: 'lt_unpaid',
      name: 'Unpaid Leave (LWP)',
      code: 'LWP',
      allowance: 0,
      isPaid: false,
      isActive: true,
      requiresDocument: false,
      color: '#64748B',
      bgColor: '#F1F5F9',
      icon: 'clock',
      description: 'Extended approved leave without pay (Loss of Pay).'
    },
    {
      id: 'lt_maternity',
      name: 'Maternity Leave',
      code: 'ML',
      allowance: 90,
      isPaid: true,
      isActive: true,
      requiresDocument: true,
      color: '#EC4899',
      bgColor: '#FCE7F3',
      icon: 'baby',
      description: 'Paid leave for expecting and new mothers for childbirth and care.'
    },
    {
      id: 'lt_paternity',
      name: 'Paternity Leave',
      code: 'PTL',
      allowance: 14,
      isPaid: true,
      isActive: true,
      requiresDocument: false,
      color: '#8B5CF6',
      bgColor: '#F5F3FF',
      icon: 'heart',
      description: 'Leave for new fathers or adoptive parents to support family.'
    }
  ];

  const employees = [
    {
      id: 'EMP001',
      name: 'Sarah Jenkins',
      email: 'sarah.jenkins@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'Senior Frontend Engineer',
      joiningDate: '2023-03-15',
      status: 'Active',
      phone: '+1 (555) 234-5678',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'SJ'
    },
    {
      id: 'EMP002',
      name: 'Michael Chen',
      email: 'michael.chen@company.com',
      role: 'Manager',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'Engineering Manager',
      joiningDate: '2021-06-01',
      status: 'Active',
      phone: '+1 (555) 345-6789',
      managerId: 'EMP003',
      managerName: 'David Miller',
      avatar: 'MC'
    },
    {
      id: 'EMP003',
      name: 'David Miller',
      email: 'david.miller@company.com',
      role: 'Admin',
      department: 'dept_hr',
      departmentName: 'Human Resources',
      jobTitle: 'VP of People & HR Admin',
      joiningDate: '2020-01-10',
      status: 'Active',
      phone: '+1 (555) 456-7890',
      managerId: null,
      managerName: 'Board of Directors',
      avatar: 'DM'
    },
    {
      id: 'EMP004',
      name: 'Emily Watson',
      email: 'emily.watson@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'Fullstack Developer',
      joiningDate: '2023-08-20',
      status: 'Active',
      phone: '+1 (555) 567-8901',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'EW'
    },
    {
      id: 'EMP005',
      name: 'James Rodriguez',
      email: 'james.rodriguez@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'Backend Engineer',
      joiningDate: '2022-11-05',
      status: 'Active',
      phone: '+1 (555) 678-9012',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'JR'
    },
    {
      id: 'EMP006',
      name: 'Sophia Ramirez',
      email: 'sophia.ramirez@company.com',
      role: 'Manager',
      department: 'dept_mkt',
      departmentName: 'Marketing & Sales',
      jobTitle: 'Marketing Director',
      joiningDate: '2022-04-12',
      status: 'Active',
      phone: '+1 (555) 789-0123',
      managerId: 'EMP003',
      managerName: 'David Miller',
      avatar: 'SR'
    },
    {
      id: 'EMP007',
      name: 'Alex Carter',
      email: 'alex.carter@company.com',
      role: 'Manager',
      department: 'dept_des',
      departmentName: 'Product & Design',
      jobTitle: 'Design Lead',
      joiningDate: '2022-02-18',
      status: 'Active',
      phone: '+1 (555) 890-1234',
      managerId: 'EMP003',
      managerName: 'David Miller',
      avatar: 'AC'
    },
    {
      id: 'EMP008',
      name: 'Priya Sharma',
      email: 'priya.sharma@company.com',
      role: 'Employee',
      department: 'dept_des',
      departmentName: 'Product & Design',
      jobTitle: 'Senior UI/UX Designer',
      joiningDate: '2023-05-10',
      status: 'Active',
      phone: '+1 (555) 901-2345',
      managerId: 'EMP007',
      managerName: 'Alex Carter',
      avatar: 'PS'
    },
    {
      id: 'EMP009',
      name: 'Liam Johnson',
      email: 'liam.johnson@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'DevOps Specialist',
      joiningDate: '2023-01-14',
      status: 'Active',
      phone: '+1 (555) 012-3456',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'LJ'
    },
    {
      id: 'EMP010',
      name: 'Olivia Martinez',
      email: 'olivia.martinez@company.com',
      role: 'Employee',
      department: 'dept_mkt',
      departmentName: 'Marketing & Sales',
      jobTitle: 'Content Strategist',
      joiningDate: '2023-09-01',
      status: 'Active',
      phone: '+1 (555) 123-4567',
      managerId: 'EMP006',
      managerName: 'Sophia Ramirez',
      avatar: 'OM'
    },
    {
      id: 'EMP011',
      name: 'Lucas Kim',
      email: 'lucas.kim@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'QA Automation Engineer',
      joiningDate: '2024-01-08',
      status: 'Active',
      phone: '+1 (555) 234-9876',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'LK'
    },
    {
      id: 'EMP012',
      name: 'Hannah Abbott',
      email: 'hannah.abbott@company.com',
      role: 'Employee',
      department: 'dept_hr',
      departmentName: 'Human Resources',
      jobTitle: 'HR Specialist',
      joiningDate: '2023-04-17',
      status: 'Active',
      phone: '+1 (555) 345-8765',
      managerId: 'EMP003',
      managerName: 'David Miller',
      avatar: 'HA'
    },
    {
      id: 'EMP013',
      name: 'Daniel Brooks',
      email: 'daniel.brooks@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'Software Engineer',
      joiningDate: '2024-02-15',
      status: 'Active',
      phone: '+1 (555) 456-7654',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'DB'
    },
    {
      id: 'EMP014',
      name: 'Aisha Patel',
      email: 'aisha.patel@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'Mobile App Developer',
      joiningDate: '2023-10-10',
      status: 'Active',
      phone: '+1 (555) 567-6543',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'AP'
    },
    {
      id: 'EMP015',
      name: 'Marcus Bell',
      email: 'marcus.bell@company.com',
      role: 'Employee',
      department: 'dept_dev',
      departmentName: 'Development & Engineering',
      jobTitle: 'Cloud Architect',
      joiningDate: '2022-07-25',
      status: 'Active',
      phone: '+1 (555) 678-5432',
      managerId: 'EMP002',
      managerName: 'Michael Chen',
      avatar: 'MB'
    }
  ];

  const leaveBalances = {};
  employees.forEach(emp => {
    leaveBalances[emp.id] = {
      lt_casual: { total: 8, used: emp.id === 'EMP001' ? 0.5 : 1, pending: 0 },
      lt_sick: { total: 12, used: emp.id === 'EMP001' ? 2 : 2, pending: 0 },
      lt_earned: { total: 15, used: 0, pending: 0 },
      lt_annual: { total: 24, used: emp.id === 'EMP001' ? 5 : 4, pending: emp.id === 'EMP001' ? 4 : 0 },
      lt_unpaid: { total: 0, used: 0, pending: 0 },
      lt_maternity: { total: 90, used: 0, pending: 0 },
      lt_paternity: { total: 14, used: 0, pending: 0 }
    };
  });

  const holidays = [
    { id: 'hol_1', name: "New Year's Day", date: '2026-01-01', type: 'Public', isFloating: false },
    { id: 'hol_2', name: 'Martin Luther King Jr. Day', date: '2026-01-19', type: 'Public', isFloating: false },
    { id: 'hol_3', name: "Presidents' Day", date: '2026-02-16', type: 'Public', isFloating: false },
    { id: 'hol_4', name: 'Good Friday', date: '2026-04-03', type: 'Company', isFloating: false },
    { id: 'hol_5', name: 'Memorial Day', date: '2026-05-25', type: 'Public', isFloating: false },
    { id: 'hol_6', name: 'Juneteenth', date: '2026-06-19', type: 'Public', isFloating: false },
    { id: 'hol_7', name: 'Independence Day (Observed)', date: '2026-07-03', type: 'Public', isFloating: false },
    { id: 'hol_8', name: 'Labor Day', date: '2026-09-07', type: 'Public', isFloating: false },
    { id: 'hol_9', name: 'Veterans Day', date: '2026-11-11', type: 'Public', isFloating: false },
    { id: 'hol_10', name: 'Thanksgiving Day', date: '2026-11-26', type: 'Public', isFloating: false },
    { id: 'hol_11', name: 'Day After Thanksgiving', date: '2026-11-27', type: 'Company', isFloating: false },
    { id: 'hol_12', name: 'Christmas Day', date: '2026-12-25', type: 'Public', isFloating: false }
  ];

  const leaveRequests = [
    {
      id: 'LR-1001',
      employeeId: 'EMP001',
      employeeName: 'Sarah Jenkins',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_annual',
      leaveTypeName: 'Paid Leave',
      startDate: '2026-10-20',
      endDate: '2026-10-23',
      days: 4,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Family autumn holiday trip and relaxation.',
      attachment: null,
      appliedDate: '2026-10-10',
      status: 'Pending',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: null,
      approvalComment: null,
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP001',
          actorName: 'Sarah Jenkins',
          actorRole: 'Employee',
          comment: 'Family autumn holiday trip and relaxation.',
          timestamp: '2026-10-10T10:30:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1002',
      employeeId: 'EMP001',
      employeeName: 'Sarah Jenkins',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_sick',
      leaveTypeName: 'Sick Leave',
      startDate: '2026-09-14',
      endDate: '2026-09-15',
      days: 2,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Severe seasonal flu symptoms and medical visit.',
      attachment: { name: 'medical-note.pdf', size: 42150, type: 'application/pdf' },
      appliedDate: '2026-09-13',
      status: 'Approved',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: '2026-09-13',
      approvalComment: 'Approved. Take rest and recover soon.',
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP001',
          actorName: 'Sarah Jenkins',
          actorRole: 'Employee',
          comment: 'Severe seasonal flu symptoms and medical visit.',
          timestamp: '2026-09-13T09:00:00.000Z'
        },
        {
          action: 'Approved',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Approved. Take rest and recover soon.',
          timestamp: '2026-09-13T14:15:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1003',
      employeeId: 'EMP001',
      employeeName: 'Sarah Jenkins',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_annual',
      leaveTypeName: 'Paid Leave',
      startDate: '2026-07-20',
      endDate: '2026-07-24',
      days: 5,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Annual summer family vacation.',
      attachment: null,
      appliedDate: '2026-07-01',
      status: 'Approved',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: '2026-07-03',
      approvalComment: 'Sprint coverage confirmed. Enjoy your vacation.',
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP001',
          actorName: 'Sarah Jenkins',
          actorRole: 'Employee',
          comment: 'Annual summer family vacation.',
          timestamp: '2026-07-01T11:00:00.000Z'
        },
        {
          action: 'Approved',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Sprint coverage confirmed. Enjoy your vacation.',
          timestamp: '2026-07-03T10:20:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1004',
      employeeId: 'EMP001',
      employeeName: 'Sarah Jenkins',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_casual',
      leaveTypeName: 'Casual Leave',
      startDate: '2026-06-05',
      endDate: '2026-06-05',
      days: 0.5,
      isHalfDay: true,
      halfDayPeriod: 'Afternoon',
      reason: 'Personal apartment lease signing and bank appointment.',
      attachment: null,
      appliedDate: '2026-06-02',
      status: 'Approved',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: '2026-06-03',
      approvalComment: 'Half-day approved.',
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP001',
          actorName: 'Sarah Jenkins',
          actorRole: 'Employee',
          comment: 'Personal apartment lease signing and bank appointment.',
          timestamp: '2026-06-02T09:15:00.000Z'
        },
        {
          action: 'Approved',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Half-day approved.',
          timestamp: '2026-06-03T11:00:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1005',
      employeeId: 'EMP001',
      employeeName: 'Sarah Jenkins',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_annual',
      leaveTypeName: 'Paid Leave',
      startDate: '2026-05-18',
      endDate: '2026-05-22',
      days: 5,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Trip to attend friend wedding in Europe.',
      attachment: null,
      appliedDate: '2026-05-01',
      status: 'Rejected',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: '2026-05-03',
      approvalComment: null,
      rejectionReason: 'Conflict with major Q2 release code freeze and client migration.',
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP001',
          actorName: 'Sarah Jenkins',
          actorRole: 'Employee',
          comment: 'Trip to attend friend wedding in Europe.',
          timestamp: '2026-05-01T10:00:00.000Z'
        },
        {
          action: 'Rejected',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Conflict with major Q2 release code freeze and client migration.',
          timestamp: '2026-05-03T15:30:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1006',
      employeeId: 'EMP004',
      employeeName: 'Emily Watson',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_annual',
      leaveTypeName: 'Paid Leave',
      startDate: '2026-10-16',
      endDate: '2026-10-16',
      days: 1,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Personal family event.',
      attachment: null,
      appliedDate: '2026-10-08',
      status: 'Approved',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: '2026-10-09',
      approvalComment: 'Approved.',
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP004',
          actorName: 'Emily Watson',
          actorRole: 'Employee',
          comment: 'Personal family event.',
          timestamp: '2026-10-08T10:00:00.000Z'
        },
        {
          action: 'Approved',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Approved.',
          timestamp: '2026-10-09T12:00:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1007',
      employeeId: 'EMP005',
      employeeName: 'James Rodriguez',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_annual',
      leaveTypeName: 'Paid Leave',
      startDate: '2026-10-15',
      endDate: '2026-10-17',
      days: 3,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Camping weekend trip.',
      attachment: null,
      appliedDate: '2026-10-05',
      status: 'Approved',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: '2026-10-06',
      approvalComment: 'Approved.',
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP005',
          actorName: 'James Rodriguez',
          actorRole: 'Employee',
          comment: 'Camping weekend trip.',
          timestamp: '2026-10-05T11:00:00.000Z'
        },
        {
          action: 'Approved',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Approved.',
          timestamp: '2026-10-06T09:00:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1008',
      employeeId: 'EMP009',
      employeeName: 'Liam Johnson',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_sick',
      leaveTypeName: 'Sick Leave',
      startDate: '2026-10-16',
      endDate: '2026-10-17',
      days: 2,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Dental emergency procedure.',
      attachment: null,
      appliedDate: '2026-10-15',
      status: 'Approved',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: '2026-10-15',
      approvalComment: 'Approved for medical care.',
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP009',
          actorName: 'Liam Johnson',
          actorRole: 'Employee',
          comment: 'Dental emergency procedure.',
          timestamp: '2026-10-15T08:00:00.000Z'
        },
        {
          action: 'Approved',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Approved for medical care.',
          timestamp: '2026-10-15T08:45:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1009',
      employeeId: 'EMP008',
      employeeName: 'Priya Sharma',
      departmentId: 'dept_des',
      departmentName: 'Product & Design',
      leaveTypeId: 'lt_annual',
      leaveTypeName: 'Paid Leave',
      startDate: '2026-10-26',
      endDate: '2026-10-30',
      days: 5,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Diwali celebration festival leave.',
      attachment: null,
      appliedDate: '2026-10-11',
      status: 'Pending',
      approverId: 'EMP007',
      approverName: 'Alex Carter',
      approvalDate: null,
      approvalComment: null,
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP008',
          actorName: 'Priya Sharma',
          actorRole: 'Employee',
          comment: 'Diwali celebration festival leave.',
          timestamp: '2026-10-11T10:00:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1010',
      employeeId: 'EMP010',
      employeeName: 'Olivia Martinez',
      departmentId: 'dept_mkt',
      departmentName: 'Marketing & Sales',
      leaveTypeId: 'lt_casual',
      leaveTypeName: 'Casual Leave',
      startDate: '2026-10-21',
      endDate: '2026-10-21',
      days: 1,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Home maintenance inspection.',
      attachment: null,
      appliedDate: '2026-10-12',
      status: 'Pending',
      approverId: 'EMP006',
      approverName: 'Sophia Ramirez',
      approvalDate: null,
      approvalComment: null,
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP010',
          actorName: 'Olivia Martinez',
          actorRole: 'Employee',
          comment: 'Home maintenance inspection.',
          timestamp: '2026-10-12T09:00:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1011',
      employeeId: 'EMP014',
      employeeName: 'Aisha Patel',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_annual',
      leaveTypeName: 'Paid Leave',
      startDate: '2026-10-19',
      endDate: '2026-10-21',
      days: 3,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Family anniversary gathering.',
      attachment: null,
      appliedDate: '2026-10-14',
      status: 'Pending',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: null,
      approvalComment: null,
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP014',
          actorName: 'Aisha Patel',
          actorRole: 'Employee',
          comment: 'Family anniversary gathering.',
          timestamp: '2026-10-14T14:00:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1012',
      employeeId: 'EMP001',
      employeeName: 'Sarah Jenkins',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_casual',
      leaveTypeName: 'Casual Leave',
      startDate: '2026-03-12',
      endDate: '2026-03-12',
      days: 1,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'DMV vehicle renewal and errands.',
      attachment: null,
      appliedDate: '2026-03-05',
      status: 'Cancelled',
      approverId: 'EMP002',
      approverName: 'Michael Chen',
      approvalDate: null,
      approvalComment: null,
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP001',
          actorName: 'Sarah Jenkins',
          actorRole: 'Employee',
          comment: 'DMV vehicle renewal and errands.',
          timestamp: '2026-03-05T10:00:00.000Z'
        },
        {
          action: 'Cancelled',
          actorId: 'EMP001',
          actorName: 'Sarah Jenkins',
          actorRole: 'Employee',
          comment: 'Cancelled by applicant.',
          timestamp: '2026-03-06T11:00:00.000Z'
        }
      ]
    },
    {
      id: 'LR-1013',
      employeeId: 'EMP002',
      employeeName: 'Michael Chen',
      departmentId: 'dept_dev',
      departmentName: 'Development & Engineering',
      leaveTypeId: 'lt_earned',
      leaveTypeName: 'Earned Leave',
      startDate: '2026-12-14',
      endDate: '2026-12-15',
      days: 2,
      isHalfDay: false,
      halfDayPeriod: null,
      reason: 'Year-end family travel.',
      attachment: null,
      appliedDate: '2026-12-01',
      status: 'Pending',
      approverId: 'EMP003',
      approverName: 'David Miller',
      approvalDate: null,
      approvalComment: null,
      rejectionReason: null,
      approvalHistory: [
        {
          action: 'Submitted',
          actorId: 'EMP002',
          actorName: 'Michael Chen',
          actorRole: 'Manager',
          comment: 'Year-end family travel.',
          timestamp: '2026-12-01T09:30:00.000Z'
        }
      ]
    }
  ];

  const schedules = employees.map((emp, index) => {
    let shift = 'Morning (09:00 - 17:30)';
    if (index % 4 === 1) shift = 'Afternoon (13:00 - 21:30)';
    if (index === 8) shift = 'Night Shift (21:00 - 05:30)';

    return {
      id: `SCH-${emp.id}`,
      employeeId: emp.id,
      employeeName: emp.name,
      departmentId: emp.department,
      shift,
      workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      restDays: ['Saturday', 'Sunday'],
      hoursPerWeek: 40
    };
  });

  const notifications = [
    {
      id: 'notif_1',
      recipientId: 'EMP001',
      type: 'leave_pending',
      title: 'Leave Request Submitted',
      message: 'Your Paid Leave request for 20 Oct - 23 Oct (4 days) has been submitted to Michael Chen for approval.',
      date: '2026-10-10 10:30',
      isRead: false
    },
    {
      id: 'notif_2',
      recipientId: 'EMP002',
      type: 'approval_required',
      title: 'Action Needed: Leave Request',
      message: 'Sarah Jenkins requested 4 days Paid Leave (20 Oct - 23 Oct).',
      date: '2026-10-10 10:31',
      isRead: false
    },
    {
      id: 'notif_3',
      recipientId: 'EMP002',
      type: 'staffing_shortage',
      title: 'Potential Staffing Shortage Alert',
      message: 'Development department has 3 employees on leave on 16 Oct 2026. Staffing level is near minimum threshold (6 required).',
      date: '2026-10-15 09:00',
      isRead: false
    },
    {
      id: 'notif_4',
      recipientId: 'EMP001',
      type: 'leave_approved',
      title: 'Sick Leave Approved',
      message: 'Your Sick Leave for 14 Sep - 15 Sep was approved by Michael Chen.',
      date: '2026-09-13 14:15',
      isRead: true
    },
    {
      id: 'notif_5',
      recipientId: 'EMP003',
      type: 'approval_required',
      title: 'Manager Leave Request Pending',
      message: 'Michael Chen (Engineering Manager) requested 2 days Earned Leave (14 Dec - 15 Dec).',
      date: '2026-12-01 09:30',
      isRead: false
    }
  ];

  const policies = {
    excludeWeekends: true,
    excludeHolidays: true,
    allowHalfDays: true,
    requireAttachmentForSickLeaveDays: 3,
    maxConsecutiveLeaveDays: 30,
    minAdvanceNoticeDays: 0,
    carryForwardEnabled: true,
    maxCarryForwardDays: 5,
    allowAdminApprovalForManagers: true,
    allowAdminDirectApproval: true,
    allowAdminSelfApproval: false
  };

  const settings = {
    companyName: 'Apex Innovations Corp',
    fiscalYearStart: '2026-01-01',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    dailyWorkHours: 8,
    theme: 'light',
    emailNotifications: true,
    slackNotifications: false,
    requireAttachmentForSickLeaveDays: 3,
    allowHalfDays: true
  };

  const auditLogs = [
    {
      id: 'AUD-1001',
      timestamp: '2026-12-01T09:30:00.000Z',
      actorId: 'EMP002',
      actorName: 'Michael Chen',
      actorRole: 'Manager',
      action: 'LEAVE_SUBMITTED',
      targetType: 'LeaveRequest',
      targetId: 'LR-1013',
      details: 'Submitted 2 day(s) Earned Leave (2026-12-14 to 2026-12-15) routed to Admin David Miller.'
    },
    {
      id: 'AUD-1002',
      timestamp: '2026-10-15T08:45:00.000Z',
      actorId: 'EMP002',
      actorName: 'Michael Chen',
      actorRole: 'Manager',
      action: 'LEAVE_APPROVED',
      targetType: 'LeaveRequest',
      targetId: 'LR-1008',
      details: 'Approved Sick Leave (2 days) for Liam Johnson.'
    },
    {
      id: 'AUD-1003',
      timestamp: '2026-10-10T10:30:00.000Z',
      actorId: 'EMP001',
      actorName: 'Sarah Jenkins',
      actorRole: 'Employee',
      action: 'LEAVE_SUBMITTED',
      targetType: 'LeaveRequest',
      targetId: 'LR-1001',
      details: 'Submitted 4 day(s) Paid Leave (2026-10-20 to 2026-10-23).'
    }
  ];

  return {
    departments,
    leaveTypes,
    employees,
    leaveBalances,
    holidays,
    leaveRequests,
    schedules,
    notifications,
    policies,
    settings,
    auditLogs,
    sessions: {}
  };
}

module.exports = { createSeedData };
