function isValidWalletAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

function isValidDate(dateString) {
  const date = new Date(dateString);
  return (
    date instanceof Date &&
    !Number.isNaN(date.getTime()) &&
    /^\d{4}-\d{2}-\d{2}$/.test(dateString)
  );
}

module.exports = {
  isValidWalletAddress,
  isValidDate,
};

