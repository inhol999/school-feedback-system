const CATEGORY_DEPARTMENT_NAMES = Object.freeze({
    Academic: 'Academic Department',
    Facilities: 'Facilities Department',
    'Internet and Technology': 'IT Department',
    Teaching: 'Academic Department',
    'Student Services': 'Student Services',
    Other: 'Administration'
});

function departmentNameForCategory(categoryName) {
    return CATEGORY_DEPARTMENT_NAMES[categoryName] || null;
}

module.exports = { CATEGORY_DEPARTMENT_NAMES, departmentNameForCategory };
