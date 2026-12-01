// Each entry pairs a catalogue term with its aliases, definition and cases.
const entries = [
["Ad hominem","personal attack","Attacking a speaker in place of answering their argument.",[
["He says the trailer gave away the ending. This is a guy who wears sunglasses indoors. I think we can dismiss that one.","His sunglasses don’t tell us what the trailer showed."],
["Don’t bother checking her breakdown of the ticket fees. Have you seen what she charges for a haircut?","Her prices have no bearing on whether she added up the ticket fees correctly."]]],
["Appeal to popularity","bandwagon|ad populum|appeal to the people","Treating widespread belief as proof.",[
["The whole group chat thinks those two singers are secretly dating. There are fourteen of us. What more proof do you need?","Fourteen people can all be repeating the same guess."],
["Look how many people reposted that photo. Of course it’s real.","Reposts tell you how far the photo travelled. They don’t authenticate it."]]],
["False dilemma","false dichotomy|either or|black and white thinking","Presenting two choices as the only possibilities.",[
["Either we watch all three movies tonight or we give up on movie night altogether.","They could watch one tonight and save the others."],
["You won’t spend two hundred bucks on a concert ticket? Guess you don’t like the band.","Someone can love the band and still have a rent payment."]]],
["Slippery slope","domino fallacy","Assuming a first step will trigger an unsupported chain of consequences.",[
["Let one person add a song to the wedding playlist and everyone will want a turn. Soon we’ll be standing around while somebody plays a podcast.","One request doesn’t explain how the couple would lose control of the whole playlist."],
["The cinema’s trying an intermission. Next it’ll be two breaks, then ads in every scene. Give it a year and we’ll be paying to watch commercials.","A single break doesn’t make the rest of that chain inevitable."]]],
["Straw man","strawman","Distorting a position to make it easier to attack.",[
["I asked if we could turn the bass down a little. Apparently my roommate thinks I want us to live in total silence.","Lowering the bass gets recast as banning sound."],
["You said the finale needed another ten minutes. Come on, nobody wants a six-hour episode.","The reply attacks a much bigger request than the one anyone made."]]],
["Hasty generalization","hasty generalisation|overgeneralization|small sample","Drawing a broad conclusion from too little evidence.",[
["The festival’s first two food stalls both sold dumplings. Might as well take down the map. We know what every stall sells.","Two neighbouring stalls are a thin sample of a whole festival.","Anecdotal fallacy"],
["The first two reviews mention a broken zipper. Every jacket they’ve ever made must be falling apart.","Two reported failures can’t establish that every jacket is defective."]]],
["False cause","post hoc|post hoc ergo propter hoc|questionable cause","Inferring causation without adequate evidence.",[
["We were losing until I switched to the other end of the couch. Nobody touch my seat for the playoffs.","The score changing after the move doesn’t give the seat credit for the comeback."],
["I changed my profile picture and ten minutes later my package arrived. Next time shipping is slow, I know what to do.","The timing is the only connection offered between the photo and the delivery."]]],
["Circular reasoning","begging the question|circular argument|petitio principii","Using the conclusion as support for itself.",[
["How do I know this account posts genuine leaks? Its sources are solid. How do I know the sources are solid? They’re the ones behind all those genuine leaks.","Each claim borrows its entire credibility from the other."],
["The host makes the final call because it’s their decision to make. Why is it theirs? Because they get the final call.","The explanation repeats the rule without giving a reason for it."]]],
["Appeal to ignorance","argument from ignorance|ad ignorantiam","Taking a lack of disproof as proof, or vice versa.",[
["Nobody’s proved the drummer didn’t sneak a secret track onto the vinyl. So yes, there’s a secret track.","A secret track still needs evidence of its own."],
["Nobody can find a photo of me eating the last slice. That proves I didn’t eat it.","A missing photo leaves open what happened to the slice."]]],
["Appeal to tradition","traditionalism|ad antiquitatem","Using a practice’s age as proof that it is right.",[
["We’ve done the road-trip playlist in alphabetical order since we were seventeen. That makes it the best system.","A long-running habit doesn’t establish which order makes the best trip."],
["Of course the birthday person has to sing karaoke first. That’s how we’ve always done it, so it’s the right way.","The custom’s age is the only reason given for keeping it."]]],
["Red herring","irrelevant diversion","Diverting attention to an unrelated issue.",[
["Did I sell your spare ticket for more than I paid? Can we talk about how good our seats were?","The view from the seats sidesteps the question about the money."],
["Where did the tip jar money go? I’d like to remind everyone that our band has never sounded tighter.","How well the band played doesn’t account for the missing cash."]]],
["Appeal to false authority","appeal to authority|false authority|ad verecundiam","Using prestige outside the relevant field as proof.",[
["A director who’s won three Oscars says this speaker cable uses less electricity. Three Oscars. I’m satisfied.","Film awards don’t establish expertise in electrical measurements."],
["My favourite striker says this phone takes sharper pictures. You don’t score that many goals without knowing what you’re talking about.","Scoring goals gives us no reason to trust a camera comparison."]]],
["Sunk cost fallacy","sunk cost|escalation of commitment","Using irrecoverable past costs to justify further spending.",[
["Neither of us likes this show anymore. But we’ve already watched five seasons, so we owe it another two.","Those five seasons are spent either way. Only the next two are still up for a decision."],
["The cover charge is nonrefundable, the music’s awful, and we’d both rather leave. We paid thirty bucks, though. We have to stay.","Staying longer won’t recover the cover charge."]]],
["Appeal to pity","ad misericordiam","Using sympathy as evidence for an unrelated conclusion.",[
["My pie has to win the blind tasting. I missed the last bus getting it here.","The trip sounds miserable, but it tells the judges nothing about the pie’s flavour."],
["Please count that dart as a bullseye. I’ve had a terrible week.","A rough week doesn’t change where the dart landed."]]],
["Equivocation","ambiguity|semantic equivocation","Switching the meaning of a term within an argument.",[
["The festival promised a free stage. We didn’t pay for tickets, so clearly the stage is free for our band to use tonight.","Free shifts from free to attend to available for booking."],
["You said the band was independent. Now you’re telling me they depend on a van to get to shows. Which is it?","Independent describes their label arrangement. Depending on transport uses a different sense of the word."]]],
["Tu quoque","appeal to hypocrisy|whataboutism","Dismissing criticism because the critic also does the thing criticized.",[
["You’re telling me I spoiled the ending? You spoiled a finale last month, so I did nothing wrong.","The other person’s past spoiler doesn’t excuse this one.","Ad hominem"],
["My brother says I should ask before posting photos of him. He posted one of me last summer, so his point is worthless.","His own lapse doesn’t settle whether asking permission is reasonable.","Ad hominem"]]],
["Anecdotal fallacy","anecdotal evidence|appeal to anecdote","Treating a personal story as sufficient evidence for a general claim.",[
["My cousin met her partner in the queue for a burrito. Forget dating apps. Burrito queues work for everybody.","One good story can’t predict how everyone else will meet a partner.","Hasty generalization"],
["I bought the cheapest seat and got moved to the front row. Buying the cheapest seat is how you get front row every time.","One lucky upgrade doesn’t establish a reliable ticket strategy.","Hasty generalization"]]],
["No true Scotsman","appeal to purity","Redefining a group to dismiss a counterexample.",[
["No horror fan watches through their fingers. Your sister loves horror and does that? Then she’s not a real horror fan.","The speaker redefines who counts as a fan to dismiss the counterexample."],
["Every vinyl collector owns a turntable. You collect records but borrow a player? Then you don’t count as a collector.","The membership rule changes as soon as someone contradicts the claim."]]]
];
export const catalog = entries.map(([name,aliases,definition])=>({name,aliases:aliases.split("|"),definition})).sort((a,b)=>a.name.localeCompare(b.name));
export const cases = entries.flatMap(([name,,,rows])=>rows.map(([quote,reason,...others])=>({quote,reason,answers:[name,...others]})));
