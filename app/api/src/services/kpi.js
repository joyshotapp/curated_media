export function computeKpis({ deliveryLogs = [], behaviors = [] }) {
  const eventOf = (log) => log.event ?? log.response_payload?.event ?? (log.status === "sent" ? "sent" : log.status);
  const sent = deliveryLogs.filter((x) => x.status === "sent" && eventOf(x) === "sent").length;
  const opens = deliveryLogs.filter((x) => eventOf(x) === "open").length;
  const clicks = deliveryLogs.filter((x) => eventOf(x) === "click").length;
  const saves = behaviors.filter((x) => x.action === "save").length;

  return {
    sent_count: sent,
    open_rate: sent === 0 ? 0 : Number(((opens / sent) * 100).toFixed(2)),
    click_rate: sent === 0 ? 0 : Number(((clicks / sent) * 100).toFixed(2)),
    save_count: saves
  };
}
