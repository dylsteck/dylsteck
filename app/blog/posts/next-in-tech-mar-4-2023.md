---
title: 'Next in Tech - Mar. 4, 2023'
publishedAt: '2023-03-04'
summary: 'Next in Tech - Mar. 4, 2023'
cover: 'https://res.cloudinary.com/dz3c2rl2o/image/upload/v1704142856/media/NextInTechMar42023.png'
---

Happy Saturday and welcome back to Next in Tech! Hope everyone had a great week. We're back with many new developments after a short hiatus last week:

## Coinbase launches Base L2

![Base by Coinbase](https://res.cloudinary.com/dz3c2rl2o/image/upload/v1704142852/media/CoinbaseBaseL2.png)

Have you been wondering what all the blue dots on crypto Twitter were about? The wait is finally over, as we now know it was marketing for the release of Coinbase’s new L2 called [Base](https://base.org). Base is built to scale large dapps, which makes sense since L2s are built for lower fees and security, and can support games, NFTs, DEXs, and more. Base's launch was so popular that their [Base, Introduced NFT collection](https://twitter.com/BuildOnBase/status/1629981232732749830) has been minted over 350K times and(as of 2/26/23) is the number one gas burner of the last 24 hours. The L2 is built on Optimism’s [OP Stack](https://stack.optimism.io/) and is currently available as a testnet.

When [describing their motivations and goals for building Base](https://base.mirror.xyz/jjQnUq_UNTQOk7psnGBFOsShi7FlrRp8xevQUipG_Gk), the Coinbase Team outlined how crucial they think it is for the growth of web3 to build a platform that could support useful dapps and the next billion users web3. Coinbase also noted that their own stack was built mostly on web2 technologies before they began building Base, which fed into their motivation as well as pushed them to build something that could be used both internally and by developers who want to build with Coinbase-grade security.

So, what’s the future of Base and how does Coinbase envision the future of L2s? Coinbase has contributed to ecosystem infrastructure such as [EIP4844](https://www.coinbase.com/blog/supporting-eip-4844-reducing-fees-for-ethereum-layer-2-rollups), which helps reduce fees for L2 rollups. They want Base to be interoperable with other chains as opposed to an “island”, and the Coinbase team envisions a superchain forming that makes it easier to “jointly scale Ethereum”. Coinbase also announced their [Base Ecosystem Fund](https://docs.google.com/forms/d/e/1FAIpQLSeiSAod4PAbXlvvDGtHWu-GqzGpvHYfaTQR2f77AawD7GYc4Q/viewform) to support teams developing on Base.


## Spotify AI+ Token Gated Playlists

In the lead up to their [Stream On](https://newsroom.spotify.com/stream-on/) event on March 8th, Spotify has announced two key features that have the online community buzzing: an AI-powered DJ and token-gated playlists.

Spotify DJ is an OpenAI-powered service that will curate a live tracklist whenever it's activated. The tool also has a voice-based AI, using software from [the voice platform Sonatic that it acquired](https://newsroom.spotify.com/2022-06-13/spotify-to-acquire-sonantic-an-ai-voice-platform/), that narrates the set based upon relevant tracks and artists, similar to a DJ on the radio. In addition, the DJ tool resurfaces old favorites and other songs that might not be in your regular rotation. The tool is much needed for Spotify and removes friction in finding tracks to listen to. 

Spotify has also partnered with web3 communities [Overlord](https://www.overlord.xyz/) and [Kingship](https://www.kingship.io/) to pilot a token-gated playlist experiment. The feature will allow Ethereum NFT holders from each community to access exclusive playlists. Overlord is a NFT community that has also expanded into gaming, entertainment, and animation. On the other hand, Kingship is a virtual band(similar to Gorillaz) backed by UMG, with animated band members inspired by the NFT collection Bored Ape Yacht Club. The new features is only currently available on Android and in the United States, United Kingdom, Germany, and Australia.


## Uniswap Launches Mobile Wallet

On Friday, DeFi protocol Uniswap Labs launched a self-custody mobile wallet. The wallet, which is written in React Native, features a sleek design and has the Uniswap app's capabilities built directly into it. The app can currently hold up to 10,000 users on Apple's TestFlight platform, but [as Uniswap founder Hayden Adams pointed out](https://twitter.com/haydenzadams/status/1631692052927791105?s=20), they are "stuck in app review limbo for ever changing reasons". The launch occurred during ETH Denver, which is regarded as one of the largest crypto conferences in the world.

![Uniswap Mobile](https://res.cloudinary.com/dz3c2rl2o/image/upload/v1704142859/media/UniswapMobile.jpg)

In [a blog post announcing the wallet](https://uniswap.org/blog/uniswap-mobile-wallet-early-access), Uniswap elaborated that they were planning to launch in December but were delayed because of pushback from Apple. Uniswap Labs elaborated that: "Other self-custody swapping wallets have been approved, but Apple won't green-light our launch and we don't know why. We are stuck in limbo". Uniswap isn't the first crypto company to face issues launching their apps or to comment that guidelines from Apple were't clear for the crypto industry.

## Bluesky Launches Private Beta

Bluesky, a [standalone PBLCC](https://blueskyweb.xyz/blog/2-7-2022-overview) that [Jack Dorsey announced Twitter was backing in 2019](https://twitter.com/jack/status/1204766078468911106), has launched their private beta in the Apple App Store. The app is a social media app similar to Twitter, except that it's built on top of the [AT Protocol](https://atproto.com/) that Bluesky [announced last year](https://blueskyweb.org/blog/10-18-2022-the-at-protocol). 

![Bluesky iOS](https://res.cloudinary.com/dz3c2rl2o/image/upload/v1704142851/media/BlueskyiOS.png)

With the AT Protocol, users' accounts are portable between different apps or clients. And similar to Mastodon, usernames on the protocol are domain names. Developers can build apps freely on the protocol, since none of the data is locked behind APIs. This also means users can carry their following anywhere, so they don't lose their social graph is a particular service goes down or changes its policies. The app is still early and only has a few hundred people on its beta, but it's surely getting tons of interest and the beta is receiving frequent updates.

## On My Mind: Internet as a Data Source

![Screenshot essay on a standard for web content](https://res.cloudinary.com/dz3c2rl2o/image/upload/v1704142857/media/StandardForWebContentSSEssay.png)

I shared this screenshot essay on Farcaster [a bit over a week ago](https://warpcast.com/dylsteck/0x61803e) -- the topic has been on my mind. As some readers might know, I've been working on a browser called [Cortex](https://withcortex.com) for a while now. A core idea for Cortex is that users should be able to shape their data however they want -- the browser should get the data & the user can render it however they want, whether that's combining data from other sources, running whatever commands they want, or styling data differently. 

In order to shape data that way, you need to think about how data is retrieved and rendered on the web. How do you structure web data and how do you find what actions and schema can be operated on? There are two main methods that I outline in the screenshot essay:
- Building a library of app connectors, maintained both by the team and by the community. This is similar to what [Zapier](https://zapier.com/) does, except it would require much more granularity to retrieve every piece of data and every action from the site. And what happens if an app updates -- how is the app's subsequent library updated?
- Building an agent that can control the browser in realtime to perform the necessary operations. There have been many examples of this, from smaller examples like Nat Friedman's [Natbot](https://github.com/nat/natbot) to fully-funded teams like [Adpet AI's Act-I](https://www.adept.ai/blog/act-1).

## Top Links

_Interesting finds I’ve stumbled upon recently:_
- [Introducing ChatGPT and Whisper APIs by OpenAI](https://openai.com/blog/introducing-chatgpt-and-whisper-apis)
- [Did We Just Change Animation Forever? by Corridor Digital](https://www.youtube.com/watch?v=_9LX9HSQkWo)
- [ComposeDB by Ceramic](https://ceramic.network/composedb)
- [Startup CEO records entire meeting with design lead *Live Footage* by The Browser Company](https://www.youtube.com/watch?v=qixx7ESrJQg)
- [Crowd by Creature World](https://opensea.io/collection/creaturecrowd/drop)
- [Here Come the Zoomers: Silicon Valley Greets a New Generation of Teen Founders](https://www.theinformation.com/articles/here-come-the-zoomers-silicon-valley-greets-a-new-generation-of-teen-founders)
- [Poe | Fast AI Chat](https://poe.com)
- [Treehouse | Bring your own backend Tana-style frontend by Jeff Lindsay](https://github.com/treehousedev/treehouse)