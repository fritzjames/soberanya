// A simple function to format numbers with commas
const formatNumber = (num) => {
    if (num === undefined || num === null) {
        return 'N/A';
    }
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

module.exports = { formatNumber };
