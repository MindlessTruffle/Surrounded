// Each entry pairs a catalogue term with its aliases, definition and cases.
const entries = [
["Ad hominem","personal attack","Attacking a speaker in place of answering their argument.",[
["Outside the cinema","Dan reckons the trailer gave away the twist. Come on. The man wore sunglasses through the whole movie.","Dan’s odd choice of eyewear doesn’t answer his point about the trailer."],
["Looking over the ticket receipt","I wouldn’t trust Maya’s numbers. She still owes me for a pizza from March.","An unpaid pizza bill doesn’t show where Maya’s arithmetic went wrong."]]],
["Appeal to popularity","bandwagon|ad populum|appeal to the people","Treating widespread belief as proof.",[
["A rumour in the group chat","Wait, you still think they’re just friends? Even my mum thinks those two are dating.","One more person believing the rumour adds company, not evidence."],
["Someone questions a backstage photo","Fake? That photo’s been all over my feed for three days.","Repeated appearances can all trace back to the same unverified image."]]],
["False dilemma","false dichotomy|either or|black and white thinking","Presenting two choices as the only possibilities.",[
["Picking a film for tonight","If we can’t finish the trilogy tonight, let’s call the whole thing off.","They could watch one film and pick up where they left off another night."],
["Upper-bowl tickets are $200","Oh, you’re skipping it? I thought you liked them.","Enjoying the band and paying this particular ticket price are separate choices."]]],
["Slippery slope","domino fallacy","Assuming a first step will trigger an unsupported chain of consequences.",[
["A friend asks for the party playlist link","Don’t send it. Then everyone’ll want it, they’ll all skip each other’s songs, and I’ll spend my birthday breaking up fights over the aux.","One friend having the link doesn’t establish that the whole party will unravel."],
["The local cinema is trying an intermission","Give it six months. One break turns into two, then they’ll be cutting away for a car ad in the middle of the chase.","Nothing about a scheduled intermission commits the cinema to that chain of changes."]]],
["Straw man","strawman","Distorting a position to make it easier to attack.",[
["A neighbour asks for less bass after midnight","Apparently we’re supposed to sit in silence in our own flat now.","The neighbour asked for quieter bass at a particular hour, not silence."],
["Your friend wanted a longer final scene","Another ten minutes? Look, some of us don’t want a whole episode of people saying goodbye.","A few extra minutes get inflated into an entire episode of farewells."]]],
["Hasty generalization","hasty generalisation|overgeneralization|small sample","Drawing a broad conclusion from too little evidence.",[
["Two dumpling stalls by the festival gate","I’d have eaten before we came if I’d known the whole festival was dumplings.","Two stalls by the entrance tell you little about the rest of the grounds.","Anecdotal fallacy"],
["Reading the first two jacket reviews","Both zippers snapped? Yeah, that brand makes junk.","Two reviews about one part of one jacket can’t settle the quality of an entire brand."]]],
["False cause","post hoc|post hoc ergo propter hoc|questionable cause","Inferring causation without adequate evidence.",[
["Your team just tied the game","Can’t move now. We scored twice since I sat here.","The goals followed the change of seat. That’s the only link we have."],
["A delivery update finally comes through","I knew emailing them would get the van moving. Look, it got here three minutes later.","Three minutes later the van was already at the door. The timing alone doesn’t credit the email."]]],
["Circular reasoning","begging the question|circular argument|petitio principii","Using the conclusion as support for itself.",[
["Trying to verify a leaked set list","The account’s legit. They get the real set lists. And yeah, I know this one’s real because it came from them.","The list vouches for the account and the account vouches for the very same list."],
["Settling a disputed call at board-game night","Why do I get the last word? It’s my call. That’s what I’ve been saying.","Calling it your decision repeats the claim that you have the final say."]]],
["Appeal to ignorance","argument from ignorance|ad ignorantiam","Taking a lack of disproof as proof, or vice versa.",[
["Nobody has opened the limited-edition record yet","There’s a bonus track on that pressing. Nobody’s been able to tell me there isn’t.","The missing disproof gets treated as confirmation of the track."],
["A slice of birthday cake has gone missing","Show me a photo of me eating it. No photo? There you go. Wasn’t me.","A missing photo clears nobody. The slice could have been eaten off camera."]]],
["Appeal to tradition","traditionalism|ad antiquitatem","Using a practice’s age as proof that it is right.",[
["Splitting the bill after someone only had fries","We split it evenly. We’ve done it that way since we were roommates. It’s fair.","Their history explains the habit. It doesn’t settle what’s fair for this meal."],
["Someone suggests opening gifts after dinner","Before dinner. Come on, we’ve done birthdays this way since you were little.","The family’s past routine is the only reason offered for keeping that order."]]],
["Red herring","irrelevant diversion","Diverting attention to an unrelated issue.",[
["Asked how much you sold a spare ticket for","Hang on, did I tell you where we ended up sitting? I could read the set list off the floor.","The seat story leaves the resale price unanswered."],
["After a gig, someone asks about the missing tips","Can we take a second to appreciate that nobody missed the key change tonight?","A good performance doesn’t explain where the tips went."]]],
["Appeal to false authority","appeal to authority|false authority|ad verecundiam","Using prestige outside the relevant field as proof.",[
["Shopping for speakers with a friend","I’m getting these cables. That director with all the Oscars said they use less power.","Film awards don’t qualify someone to measure a cable’s electrical performance."],
["Choosing between two phone cameras","I’ll take the one in the sprinter’s ad. Fastest man on the track says it has a faster shutter. Good enough for me.","Being fast on a track doesn’t make someone an expert on shutter speeds."]]],
["Sunk cost fallacy","sunk cost|escalation of commitment","Using irrecoverable past costs to justify further spending.",[
["Four episodes left; neither of you likes the show","We can’t quit here. Do you know how many Sundays we’ve given this thing?","Those Sundays are spent either way. They don’t make the remaining episodes worth watching."],
["Twenty minutes into a disappointing club night","I’d rather go home too, but I didn’t pay thirty bucks to be here for twenty minutes.","The cover charge stays spent whether they leave now or later."]]],
["Appeal to pity","ad misericordiam","Using sympathy as evidence for an unrelated conclusion.",[
["The pie contest comes down to a blind tasting","Mine took all night. I had to start the crust over twice. Come on, give me the win.","The effort deserves sympathy, but the contest is being judged on taste."],
["A dart lands outside the ring","Could you count that one? I got dumped this morning.","The breakup explains why a favour would feel kind. It doesn’t put the dart inside the ring."]]],
["Equivocation","ambiguity|semantic equivocation","Switching the meaning of a term within an argument.",[
["Seeing “free stage” on a festival poster","Let’s book our set there Saturday. It says the stage is free.","The poster means free admission. The speaker reads it as available to book."],
["A band describes its new record as independent","Independent? Their singer just thanked about forty people who helped make it.","Independent means released outside a major label here. It doesn’t mean made without help."]]],
["Tu quoque","appeal to hypocrisy|whataboutism","Dismissing criticism because the critic also does the thing criticized.",[
["Someone asks you to put a spoiler warning on a post","That’s rich coming from the guy who texted me the final score while I was watching on delay.","His earlier spoiler doesn’t answer whether this post needs a warning.","Ad hominem"],
["Your brother asks you to take down an unflattering photo","You left that beach photo of me up all summer. I’m leaving this one.","His past behaviour doesn’t settle whether you should respect his request now.","Ad hominem"]]],
["Anecdotal fallacy","anecdotal evidence|appeal to anecdote","Treating a personal story as sufficient evidence for a general claim.",[
["A friend is thinking about paying for seat selection","Save your money. I let the airline pick and got an entire row to myself. That’s the way to fly.","One lucky assignment is a thin basis for telling someone how seat selection works.","Hasty generalization"],
["Planning when to arrive for a concert","Don’t queue. My sister walked in during the opener and got right up to the barrier. Queuing’s a waste of time.","Her sister’s experience doesn’t establish how the crowd will behave at this show.","Hasty generalization"]]],
["No true Scotsman","appeal to purity","Redefining a group to dismiss a counterexample.",[
["A horror fan admits she watched through her fingers","Okay, but if you have to cover your eyes, you’re not really a horror fan, are you?","Faced with a fan who covers her eyes, the speaker changes who gets to count as a fan."],
["Someone collects records and borrows a turntable","I meant actual collectors. You’ve got to own a player for it to count.","The owner requirement appears only to exclude the collector who contradicts the claim."]]]
];
export const catalog = entries.map(([name,aliases,definition])=>({name,aliases:aliases.split("|"),definition})).sort((a,b)=>a.name.localeCompare(b.name));
export const cases = entries.flatMap(([name,,,rows])=>rows.map(([scene,quote,reason,...others])=>({scene,quote,reason,answers:[name,...others]})));
