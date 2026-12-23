export type DueStatus = 'overdue' | 'due-soon' | 'on-time';

export function getDueStatus(dueDate: string): DueStatus {
  const today = new Date();
  const day = dueDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return 'on-time';
  if (day < dateString(today)) {
    return 'overdue';
  } else if (day <= dateString(addDays(today, 2))) {
    return 'due-soon';
  } else {
    return 'on-time';
  }
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const days = [
    'Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb',
  ];
  const months = [
    'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
  ];

  const day = days[date.getUTCDay()];
  const month = months[date.getUTCMonth()];
  const dayNumber = date.getUTCDate();
  const year = date.getUTCFullYear();

  return `${dayNumber} ${month} ${year} - ${day}`;
}

import { addDays, dateString } from './calendarDates.ts';

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}


export function isTodoDueDate(value: string | null | undefined): boolean {
  if (!value || !isCalendarDate(value.slice(0, 10))) return false;
  if (value.length === 10) return true;
  const timestamp = value.replace(' ', 'T');
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?$/i.test(timestamp)) return false;
  const withZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}Z`;
  return Number.isFinite(Date.parse(withZone));
}
