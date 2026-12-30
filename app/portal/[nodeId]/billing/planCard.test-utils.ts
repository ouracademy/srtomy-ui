import { screen, within } from "@testing-library/react";

// The card of a plan, found by its name: the order is the one of the API.
export const card = (name: string) => {
  const article = screen.getByRole("heading", { name }).closest("article");
  if (!article) throw new Error(`No card for the plan ${name}`);
  return within(article);
};
