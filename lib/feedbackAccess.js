const { DEPT_ROLES } = require('./constants');

function ownsFeedback(user, feedback) {
    return (
        user.role === 'admin' ||
        user.role === 'institutional_management' ||
        (DEPT_ROLES.includes(user.role) &&
            feedback.assigned_department_id !== null &&
            Number(feedback.assigned_department_id) === Number(user.department_id))
    );
}

module.exports = { ownsFeedback };
