import type { User, UserId } from "./types";

export const USERS: Record<UserId, User> = {
  emma: {
    id: "emma",
    name: "Emma Burgess",
    initials: "EB",
    color: "#003a70",
    role: "Senior Credit Reviewer",
  },
  icie: {
    id: "icie",
    name: "Icie Bernhard",
    initials: "IB",
    color: "#0f766e",
    role: "Credit Reviewer",
  },
  sarah: {
    id: "sarah",
    name: "Sarah Khan",
    initials: "SK",
    color: "#6d28d9",
    role: "Account Manager",
  },
  tom: {
    id: "tom",
    name: "Tom Reilly",
    initials: "TR",
    color: "#b45309",
    role: "Credit Team Lead",
  },
  carissa: {
    id: "carissa",
    name: "Carissa Aseme",
    initials: "CA",
    color: "#be185d",
    role: "Credit Reviewer",
  },
};

export const USER_LIST: User[] = Object.values(USERS);

export const SWITCHABLE_USER_IDS: UserId[] = ["emma", "icie"];
