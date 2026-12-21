import type { Role } from "@runify/validation";
import {
  type Icon,
  IconBell,
  IconCalendarPlus,
  IconFolder,
  IconMedal2,
  IconMessageReport,
  IconPencil,
  IconSearch,
} from "@tabler/icons-react";

export interface Topic {
  id: string;
  title: string;
  icon: Icon;
  /** The tour shows this alone, so it must make sense without the steps. */
  text: string;
  steps: string[];
  link: { label: string; href: string };
  /** Only for people with this role, and not part of the tour. */
  role?: Role;
}

/** The one source of the tour and the guide page. Names of buttons are the names in the app. */
export const TOPICS: Topic[] = [
  {
    id: "find",
    title: "Find a race",
    icon: IconSearch,
    text: "Races lists what is coming, with dates, prices, distances and race pack days on one page.",
    steps: [
      "Open Races and search for a name or a city, or use the filters.",
      "Open a race to see its dates, prices and place.",
      "Press Add to my races and choose your distance. You can add more than one distance of the same race.",
    ],
    link: { label: "Browse races", href: "/races" },
  },
  {
    id: "messages",
    title: "Hear about changes",
    icon: IconBell,
    text: "For every race you save, the inbox tells you when registration opens or is about to close, when a date changes, and when race day is near.",
    steps: [
      "Save a race. There is nothing to switch on.",
      "Race day reminders come 30, 14, 7 and 3 days before. The last one has the race pack details.",
      "Archive a race to stop its messages.",
    ],
    link: { label: "Open the inbox", href: "/inbox" },
  },
  {
    id: "papers",
    title: "Keep your race papers",
    icon: IconFolder,
    text: "Put the invoice, registration email or signed letter with the race, so you have it at the race pack desk. Only you can open them.",
    steps: [
      "Open the race in My races.",
      "Under Race papers, add a PDF or a photo.",
      "After the race we ask if you want to keep them. Without an answer they are deleted, and we tell you the date first.",
    ],
    link: { label: "Open My races", href: "/my-races" },
  },
  {
    id: "after",
    title: "Remember your finish",
    icon: IconMedal2,
    text: "After the race, add your finish time to get a stamp on its banner. Keep your medal, certificate, photos and story there too.",
    steps: [
      "Open the finished race in My races and add your finish time.",
      "Add your medal, certificate, photos and story under Memories.",
      "See all your medals together on the medal wall.",
    ],
    link: { label: "See the medal wall", href: "/medals" },
  },
  {
    id: "calendar",
    title: "See races in your calendar",
    icon: IconCalendarPlus,
    text: "One private link puts your races in Google Calendar, Apple Calendar or Outlook, and moves them when a date changes.",
    steps: [
      "Open My races and press Calendar link near the bottom.",
      "Press Create calendar link and add it to your calendar app.",
      "Share it only with people you trust. You can replace it or turn it off.",
    ],
    link: { label: "Open My races", href: "/my-races" },
  },
  {
    id: "help",
    title: "Help keep races right",
    icon: IconMessageReport,
    text: "Is a race missing, or is something wrong? Tell us. We check it and answer in your inbox.",
    steps: [
      "For a missing race, open the menu under your name and choose Suggest a race.",
      "For a wrong detail, press Report a mistake at the bottom of the race page.",
    ],
    link: { label: "Suggest a race", href: "/suggest" },
  },
  {
    id: "manage",
    title: "Manage races",
    icon: IconPencil,
    text: "Add races and keep them right.",
    steps: [
      "Open Manage races and press Add race, or import a file with many races.",
      "A draft saves itself while you type. Go through the steps with Next.",
      "On the last step, check the page and list the race.",
      "When you change a listed race, press Save changes. Runners who saved it are told once.",
    ],
    link: { label: "Open Manage races", href: "/admin/races" },
    role: "race_admin",
  },
];

export const TOUR = TOPICS.filter((topic) => !topic.role);
