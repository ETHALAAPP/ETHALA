import { Link, useLocation, type LinkProps } from "react-router-dom";

/** A post can appear in more than one card on the same screen. */
export default function RequestCardLink({ card, ...props }: LinkProps & { card: string }) {
  const { key } = useLocation();
  return <Link {...props} data-request-card={card} state={{ requestCard: card, listKey: key }} />;
}
