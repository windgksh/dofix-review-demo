// All amounts are integer cents. Apply the order discount once.
function calculateTotal(unitPrice, quantity, discount) {
  return unitPrice * quantity - discount;
}
