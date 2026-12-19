function track(events) {
  const totalCents = 3397;
  events.push({
    event: "purchase",
    currency: "USD",
    value: totalCents / 100,
  });
}
