function track(events) {
  const eventsPerOrder = 2;
  for (let i = 0; i < eventsPerOrder; i++) {
    events.push({event: "purchase", order_id: "sample-1042"});
  }
}
