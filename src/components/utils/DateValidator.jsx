/**
 * Date validation utility to prevent Invalid time value errors
 */
export class DateValidator {
  
  static isValidDate(date) {
    if (!date) return false;
    try {
      const d = new Date(date);
      return !isNaN(d.getTime());
    } catch (error) {
      return false;
    }
  }

  static safeParseDate(dateString, defaultValue = null) {
    if (!dateString) return defaultValue;
    try {
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? defaultValue : date;
    } catch (error) {
      console.warn('Failed to parse date:', dateString);
      return defaultValue;
    }
  }

  static safeFormatDate(date, formatStr = 'yyyy-MM-dd', defaultValue = '') {
    try {
      if (!date) return defaultValue;
      const parsedDate = typeof date === 'string' ? new Date(date) : date;
      if (isNaN(parsedDate.getTime())) return defaultValue;
      
      // Simple format handling for most common cases
      if (formatStr === 'yyyy-MM-dd') {
        return parsedDate.toISOString().split('T')[0];
      }
      
      return parsedDate.toLocaleDateString();
    } catch (error) {
      console.warn('Failed to format date:', date, error);
      return defaultValue;
    }
  }

  static sanitizeEntityDates(entity) {
    if (!entity) return entity;
    
    const dateFields = ['created_date', 'updated_date', 'due_date', 'invoice_date', 'expense_date', 'transaction_date'];
    const sanitized = { ...entity };
    
    dateFields.forEach(field => {
      if (sanitized[field] && !this.isValidDate(sanitized[field])) {
        console.warn(`Invalid date found in ${field}:`, sanitized[field]);
        sanitized[field] = null;
      }
    });
    
    return sanitized;
  }

  static sanitizeEntityArray(entities) {
    if (!Array.isArray(entities)) return [];
    return entities.map(entity => this.sanitizeEntityDates(entity));
  }
}

export default DateValidator;