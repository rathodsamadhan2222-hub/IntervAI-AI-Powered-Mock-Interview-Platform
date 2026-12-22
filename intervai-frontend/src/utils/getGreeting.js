/**
 * getGreeting.js — Dynamic greeting logic based on local hour ranges.
 */
import { Sunrise, Sun, Sunset, Moon } from 'lucide-react';

export function getGreeting() {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) {
    return {
      greeting: 'Good Morning',
      subtitle: "Ready to master today's interview?",
      icon    : Sunrise,
    };
  } else if (hour >= 12 && hour < 17) {
    return {
      greeting: 'Good Afternoon',
      subtitle: 'Keep improving your interview skills.',
      icon    : Sun,
    };
  } else if (hour >= 17 && hour < 21) {
    return {
      greeting: 'Good Evening',
      subtitle: "Let's finish the day with another interview.",
      icon    : Sunset,
    };
  } else {
    // Covers 21:00 - 23:59 and 00:00 - 04:59
    return {
      greeting: 'Good Night',
      subtitle: "Review today's progress and prepare for tomorrow.",
      icon    : Moon,
    };
  }
}
