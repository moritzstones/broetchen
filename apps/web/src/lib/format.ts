const dateTimeFormat = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const timeFormat = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" });

export const formatDateTime = (iso: string): string => dateTimeFormat.format(new Date(iso));

export const formatTime = (iso: string): string => timeFormat.format(new Date(iso));

export const startsSoon = (iso: string): boolean => {
  const diff = new Date(iso).getTime() - Date.now();
  return diff > 0 && diff < 24 * 60 * 60 * 1000;
};

export const isPast = (iso: string): boolean => new Date(iso).getTime() < Date.now();
