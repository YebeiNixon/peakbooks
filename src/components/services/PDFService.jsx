// This service now delegates all PDF generation to the backend function
class PDFService {
    
    static async generateInvoiceOrDeliveryNote(invoice, companyProfile, type = 'invoice') {
        try {
            // Use the existing generateReport function for PDF generation
            const { generateReport } = await import('@/api/functions');
            
            const reportData = {
                reportType: type === 'delivery_note' ? 'delivery_note' : 'invoice',
                branding: { 
                    companyName: companyProfile?.company_name || 'Your Company',
                    logo: companyProfile?.logo_url,
                    address: companyProfile?.address,
                    email: companyProfile?.email,
                    phone: companyProfile?.phone
                },
                data: invoice
            };
            
            const response = await generateReport({ reportData, format: 'pdf' });
            
            if (response.data) {
                // Create and download the PDF
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${type === 'delivery_note' ? 'DeliveryNote' : 'Invoice'}-${invoice.invoice_number}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                
                return { success: true };
            } else {
                throw new Error('No PDF data received from server');
            }
            
        } catch (error) {
            console.error('PDF generation error:', error);
            throw new Error(`Failed to generate ${type}: ${error.message}`);
        }
    }
    
    static async generateReceipt(transaction, companyProfile) {
        try {
            const { generateReport } = await import('@/api/functions');
            
            const reportData = {
                reportType: 'receipt',
                branding: { 
                    companyName: companyProfile?.company_name || 'Your Company',
                    logo: companyProfile?.logo_url,
                    address: companyProfile?.address,
                    email: companyProfile?.email,
                    phone: companyProfile?.phone
                },
                data: transaction
            };
            
            const response = await generateReport({ reportData, format: 'pdf' });
            
            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Receipt-${transaction.reference_number}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                
                return { success: true };
            } else {
                throw new Error('No PDF data received from server');
            }
            
        } catch (error) {
            console.error('Receipt generation error:', error);
            throw new Error(`Failed to generate receipt: ${error.message}`);
        }
    }
}

export default PDFService;