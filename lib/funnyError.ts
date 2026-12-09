/** Humorous headline + line for each failure type; the real error is always shown underneath. */
export function funnyError(msg: string): { title: string; joke: string } {
  if (/rate limit|too many|try again in/i.test(msg)) return { title: "The planners need a chai break.", joke: "You've been planning faster than they can sip. Give them a minute, then try again." };
  if (/unavailable|busy|overloaded/i.test(msg)) return { title: "Our planners are stuck in baraat traffic.", joke: "The band is playing, the horse won't move, and nobody can get through. Try again in a moment." };
  if (/malformed/i.test(msg)) return { title: "Workhorse handed in its homework in crayon. Twice.", joke: "We asked it to redo it neatly and it drew a sun again. We refused to show you a half-checked plan." };
  if (/cancel/i.test(msg)) return { title: "You called off the party.", joke: "No hard feelings. The caterers are only slightly upset. Your details are right where you left them." };
  if (/connection|closed|network|fetch/i.test(msg)) return { title: "The connection left the party early.", joke: "Probably went to find parking. Check your internet and try again." };
  if (/api key|server is missing/i.test(msg)) return { title: "The planners forgot their invitations at home.", joke: "They're at the gate without a pass. This one's on us, not you." };
  return { title: "Well, that didn't go to plan.", joke: "Ironic, for a planner. Give it another go." };
}
