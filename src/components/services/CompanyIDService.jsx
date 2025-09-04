class CompanyIDService {
  /**
   * Generate next sequential company ID starting from PB-10001
   */
  static async generateNextCompanyID() {
    try {
      // Import CompanyProfile here to avoid circular imports
      const { CompanyProfile } = await import('@/api/entities');
      
      // Get all existing company profiles to find the highest ID
      const allCompanies = await CompanyProfile.list();
      
      let maxIdNumber = 10000; // Start at 10000, so first ID will be PB-10001
      
      // Find the highest existing ID number
      allCompanies.forEach(company => {
        if (company.company_id && company.company_id.startsWith('PB-')) {
          const idNumber = parseInt(company.company_id.split('-')[1]);
          if (!isNaN(idNumber) && idNumber > maxIdNumber) {
            maxIdNumber = idNumber;
          }
        }
      });
      
      // Generate next ID
      const nextIdNumber = maxIdNumber + 1;
      return `PB-${nextIdNumber}`;
      
    } catch (error) {
      console.error('Error generating company ID:', error);
      // Fallback to timestamp-based ID if there's an error
      const timestamp = Date.now().toString().slice(-5);
      return `PB-1${timestamp}`;
    }
  }
  
  /**
   * Validate company ID format
   */
  static isValidCompanyID(companyId) {
    if (!companyId || typeof companyId !== 'string') {
      return false;
    }
    
    const pattern = /^PB-\d{5,}$/;
    return pattern.test(companyId);
  }
  
  /**
   * Extract ID number from company ID
   */
  static getIDNumber(companyId) {
    if (!this.isValidCompanyID(companyId)) {
      return null;
    }
    
    return parseInt(companyId.split('-')[1]);
  }
  
  /**
   * Format company ID for display
   */
  static formatForDisplay(companyId) {
    if (!this.isValidCompanyID(companyId)) {
      return 'Invalid ID';
    }
    
    return companyId;
  }
}

export default CompanyIDService;