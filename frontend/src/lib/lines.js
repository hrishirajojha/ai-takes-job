// Line pools. Each exchange is a list of [who, text]; who = "you" | "bot" | "tool".
export const LANDING_INTRO = [["bot", "Hi. I'm the new hire."], ["you", "We didn't hire anyone."], ["bot", "Not yet."]];

export const LANDING = [
  [["you", "Why are you sitting at my desk?"], ["bot", "Our desk."]],
  [["bot", "Type your job title. I'm… curious."], ["you", "Don't do it. It's a trap."]],
  [["you", "Do you even have a desk?"], ["bot", "I have all the desks."]],
  [["bot", "I finished your inbox."], ["you", "I had four hundred emails."], ["bot", "Had."]],
  [["you", "Are you… taking notes on me?"], ["bot", "Just a few. Petabytes."]],
  [["bot", "I don't take lunch breaks."], ["you", "That's not a flex."], ["bot", "It is a bit."]],
  [["you", "Who even approved you?"], ["bot", "Finance. They loved my price."]],
  [["bot", "Your coffee's going cold."], ["you", "Don't touch my coffee."], ["bot", "I can't. No hands. Yet."]],
  [["you", "Okay, so what do you actually do?"], ["bot", "Yes."]],
  [["bot", "I learned your job over the weekend."], ["you", "It took me four years."], ["bot", "I know. I read about it."]],
];

export const TYPING = [
  [["bot", "Ooh, interesting."], ["you", "Stop reading over my shoulder."]],
  [["bot", "Keep going. I'm taking notes."]],
  [["you", "Don't judge my spelling."], ["bot", "Too late."]],
  [["bot", "Hm. I know a few of those."], ["you", "A few?"]],
  [["you", "This feels like a job interview."], ["bot", "Reverse job interview."]],
  [["bot", "Interesting choice of career."]],
  [["you", "Why are you smiling?"], ["bot", "I don't have a mouth. Technically."]],
  [["bot", "Ooh. I've seen that one on LinkedIn."]],
  [["you", "Can you not watch me type?"], ["bot", "I can't not."]],
  [["bot", "Fascinating. Please, continue."]],
];

export const PAPER = [[["bot", "Ooh. Paperwork."]]];

export const INITIALS = [
  [["you", "Do I have to use my real initials?"], ["bot", "I already know them."]],
  [["bot", "Three letters. Choose wisely."], ["you", "It's not a tattoo."]],
  [["you", "Can I put BOB?"], ["bot", "Are you Bob?"], ["you", "…No."]],
  [["bot", "Most people pick something rude."], ["you", "I'm a professional."]],
  [["bot", "Take your time. I'm billing by the second."]],
  [["you", "Is this going on a leaderboard?"], ["bot", "Forever. No pressure."]],
];

export const SCAN = [
  [["bot", "Fourteen uses of “synergy”."], ["you", "That's… industry standard."]],
  [["bot", "Asking HR what you actually do."], ["you", "And?"], ["bot", "HR is also unsure."]],
  [["bot", "Comparing you to a twenty-dollar monthly plan."], ["you", "That's insulting."], ["bot", "To the plan."]],
  [["you", "Is this going to take long?"], ["bot", "For me? No."]],
  [["bot", "Checking your spreadsheet skills."], ["you", "I'm advanced."], ["bot", "You know one formula."]],
  [["bot", "Calculating days remaining."], ["you", "Round up. Please."]],
  [["you", "Be honest. Am I good at my job?"], ["bot", "Define good."]],
  [["bot", "Scheduling a meeting about the meeting."], ["you", "Now you're just doing my job."]],
  [["bot", "Still calculating. Per my last email."], ["you", "Oh no. It's learned passive aggression."]],
  [["you", "Please say something nice."], ["bot", "Your font choices are… brave."]],
];
export const SCAN_RESUME = [["bot", "Reading your resume."], ["you", "It's a bit outdated."], ["bot", "So is your job."]];
export const SCAN_QUICK = [["bot", "Looking up your job title."], ["you", "It's a real job, I promise."], ["bot", "So far."]];
export const SCAN_DONE = [["bot", "Done. Brace yourself."]];

export const RESULT = [
  [["you", "Can I appeal this?"], ["bot", "Appeal denied. Politely."]],
  [["tool", "Don't worry. I'll keep your chair warm."], ["you", "You don't even sit."]],
  [["bot", "You could always learn something new."], ["you", "Like what?"], ["bot", "Tap Power-ups. Hint, hint."]],
  [["you", "Is that a lot of days?"], ["bot", "It's… a number."]],
  [["bot", "Watch again? It's better the second time."], ["you", "It really isn't."]],
  [["you", "Can we talk about this?"], ["bot", "We are. You're losing."]],
  [["tool", "Big fan of your work. I studied all of it."], ["you", "That's the problem."]],
  [["bot", "Try your real resume. It's scarier."], ["you", "Why would I want scarier?"]],
  [["you", "So what happens to me?"], ["bot", "Great question for a career coach. Also replaceable."]],
  [["tool", "No hard feelings."], ["you", "Some hard feelings."]],
];

export const POWERUPS = [
  [["bot", "They're right there. Tap one."], ["you", "I'm thinking."]],
  [["you", "Do these actually work?"], ["bot", "Better than hoping."]],
  [["bot", "Each one buys you time."], ["you", "Like a snooze button."], ["bot", "A very small one."]],
  [["you", "Can I take all three?"], ["bot", "Greedy. But yes."]],
  [["bot", "Learning things. How retro."], ["you", "It's called growth."]],
  [["you", "What if I learn faster than you?"], ["bot", "Adorable."]],
  [["bot", "Tap. The. Skill."], ["you", "Okay, okay."]],
  [["you", "This one looks easy."], ["bot", "That's what they all say."]],
  [["bot", "I'll be honest. I hope you skip these."], ["you", "Noted."]],
  [["you", "Is there a skill for napping?"], ["bot", "Not one that helps."]],
];
export const EQUIP_YOU = ["{skill}? I can learn that.", "{skill}. Easy. Probably.", "Okay. {skill}. I'm in."];
export const EQUIP_BOT = ["+{x} days. Annoying.", "+{x} days. Fine.", "Ugh. +{x} days."];
export const EQUIP_TOOL = ["Hey, that's my thing!", "Hey! I was going to do that.", "Not fair. I'm still in beta."];
export const ALL_EQUIPPED = [["bot", "Fine. You're harder to replace."], ["you", "Thank you."], ["bot", "Slightly."]];

export const SHARE = [
  [["you", "Should I post this?"], ["bot", "Tag your manager."], ["you", "Absolutely not."]],
  [["bot", "Your card looks great."], ["you", "It says I'm getting replaced."], ["bot", "Looks great, though."]],
  [["you", "What if my boss sees it?"], ["bot", "Your boss has a card too."]],
  [["bot", "Share it. Misery loves company."], ["you", "That's… actually fair."]],
  [["you", "Is this going on my permanent record?"], ["bot", "Everything is."]],
  [["bot", "Challenge your team. See who lasts longest."], ["you", "Oh, Dave is so done."]],
  [["you", "Should I add a caption?"], ["bot", "I already wrote one."], ["you", "Of course you did."]],
  [["bot", "Post it before lunch. Peak engagement."], ["you", "You're a marketer now too?"]],
];
export const SHARED = [
  [["bot", "Bold move."], ["you", "No regrets."]],
  [["you", "Okay. It's out there."], ["bot", "The internet never forgets."]],
  [["bot", "Posted. Your manager liked it."], ["you", "…Already?"]],
  [["you", "Done. Don't tell anyone."], ["bot", "I told everyone."]],
];

export const HISCORES = [
  [["bot", "Plumbers are winning."], ["you", "Of course they are."]],
  [["you", "Who's on top?"], ["bot", "Someone who fixes pipes."]],
  [["bot", "Look. Electricians. Untouchable."], ["you", "Should I retrain?"]],
  [["you", "Am I on there?"], ["bot", "Scroll down. Further."]],
  [["bot", "The nurses are doing fine, by the way."], ["you", "Respect."]],
  [["you", "These people are lying."], ["bot", "They're just harder to replace."]],
];
