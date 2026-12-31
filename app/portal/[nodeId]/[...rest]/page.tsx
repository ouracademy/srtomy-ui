"use client";

import { notFound } from "next/navigation";

// Addresses of a node that no screen answers. They reach the layout of the
// node, so under a church with a single location they open its location like
// any other; everywhere else they are not found, as they would be without this.
export default function UnknownNodePage() {
  return notFound();
}
