---
title: 'Free FIP-2'
publishedAt: '2024-06-27'
summary: `A brief overview of FIP-2 and why I think it's a key unlock for Farcaster's growth`
cover: 'https://res.cloudinary.com/dz3c2rl2o/image/upload/v1719520174/media/free-fip-2-og-image.png'
---

[Farcaster](https://farcaster.xyz) has high ambitions of being a protocol that can play a major role on the Internet long-term, and I think there is a key, unexplored part of its architecture that could be a big part of its growth: [FIP-2](https://github.com/farcasterxyz/protocol/discussions/71).

![FIP-2 discussion screenshot from GitHub](https://res.cloudinary.com/dz3c2rl2o/image/upload/v1719519474/media/fip-2-gh-discussion.png)

At the time that FIP-2 was proposed, the observed problem on Farcaster was that users weren't always being served content that was relevant to their interests. Under the hood, FIP-2 allows casts to reply to an arbitrary string, similar to a cast replying to another cast(referenced by the parent cast's hash). 

You might be wondering, how does replying to an arbitray string help with serving relevant content to users? This is where things get interesting.

Long before [Channels](https://docs.farcaster.xyz/learn/what-is-farcaster/channels) were introduced, one of the most compelling ideas for FIP-2 was to have an exclusive chat for your community. For example, Dan had mocked up a [PurpleDAO](https://nouns.build/dao/base/0x8de71d80eE2C4700bC9D4F8031a2504Ca93f7088) feed (below) where the `parent_url` every cast replied to was Purple's contract address. Not only did this begin to show how FIP-2 could bring communities together, but it started to hint at what the __meaning__ behind the actual `parent_url` value could be.

![PurpleFIP2](https://res.cloudinary.com/dz3c2rl2o/image/upload/v1704142857/media/PurpleFIP2.jpg)
<br/> _(Note: funny enough, I referenced this same picture in a rather related article this time last year called ["Focus on What Doesn't Scale"](https://dylansteck.com/blog/focus-on-what-doesnt-scale))_

The actual FIP-2 `parent_url` value for most of today's channels belong to a farcaster.group TLD that Warpcast controls, but think about how many other types of links/URIs that value could represent:
- a live event like a sports game or a stream: if every cast replied to the URL of the one-time event, then you'd have a live ephemeral chat for that event
- a site/article that you're browsing: what if you could comment on the web and see what your friends said or tag them? the `parent_url` could easily be an individual website or one of its articles/subroutes

There were a few others experimenting with flexible FIP-2 values in the past, such as [Opencast](https://github.com/stephancill/opencast) allowing users cast a reply to any URL and [Buidler(below)](https://www.launchcaster.xyz/buidler)'s Chrome extension for commenting/viewing comments on any website, however it seems lately the vast majority of FIP-2 attention has gone towards querying data from/posting casts to existing channels.

![the old buidler.app UI for social commenting on FIP-2](https://res.cloudinary.com/dz3c2rl2o/image/upload/v1719519530/media/buidler-fi-old-social-commenting-extension-ui.png)

Two things stand out to me about the current state of FIP-2:
- nobody seems to be building it: personally this shocks me given how much I think this enables -- hopefully being to able to shed light on it more through posts like these will help or inspire others to build on it!
- this could be one of those unlocks that onboards more general-purpose users: if FIP-2 makes more users/developers think about Farcaster as a commenting & identity platform for whatever they want to make, then they can focus on great experiences that abstract away the need to be in a crypto-native community.

I'm really hoping that there's a still bright future for innovation on top of FIP-2 and if this is an area you're interested in, I'm always happy to chat about it [on Farcaster](https://warpcast.com/dylsteck.eth)!

<br/>
----
<br/>
__Notes:__ <br /> 1. This piece is a part of the [Farcaster Writing Hackathon](https://warpcast.com/~/channel/writinghackathon) <br /> 2. I also made this [FIP-2 Primer](https://www.youtube.com/watch?v=1UFqZ7nHs1I&t=81s) video last fall if you're interested in learning more about FIP-2!