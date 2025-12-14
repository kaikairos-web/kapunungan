const ExcelJS = require('exceljs');

const exportDataToExcel = async (data, sheetName, filename) => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheetName);

    // Add headers
    if (data.length > 0) {
        worksheet.columns = Object.keys(data[0]).map(key => ({
            header: key,
            key: key,
            width: 20
        }));
        // Add data
        worksheet.addRows(data);
    }

    // Generate buffer
    const excelBuffer = await workbook.xlsx.writeBuffer();
    return excelBuffer;
};

module.exports = { exportDataToExcel };
