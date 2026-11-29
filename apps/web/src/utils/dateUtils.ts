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

import { addDays, dateString } from './calendarDates';

