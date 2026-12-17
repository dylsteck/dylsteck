import React from "react";
import { TabType, MediaItem } from "app/types";
import { Link } from "@tanstack/react-router";
import { videos } from "app/video/videos";
import { getPublishedBlogPosts } from "app/blog/utils";
import { publishedAtToFeedDate } from "app/content/document";

export default function Media(){
    const postItems: MediaItem[] = getPublishedBlogPosts().map((post) => ({
        id: post.slug,
        date: publishedAtToFeedDate(post.metadata.publishedAt),
        title: post.metadata.title,
        description: post.metadata.summary,
        banner: post.metadata.cover ?? '',
        type: 'blog',
    }))
    const allItems = postItems.concat(videos);
    const [activeTab, setActiveTab] = React.useState<TabType>('all');
    const [activeItems, setActiveItems] = React.useState<MediaItem[]>(allItems);

    const handleTabClick = (newTab: TabType) => {
        if(newTab !== activeTab){
          setActiveTab(newTab);
          switch(newTab){
            case 'all': {
              setActiveItems(allItems);
              break;
            }
            case 'blog': {
              setActiveItems(postItems);
              break;
            }
            case 'video': {
              setActiveItems(videos);
              break;
            }
          }
        }
    }

    return(
        <div>
            <div className="mt-4 md:mt-12 mb-2 flex flex-row gap-2 items-center text-black dark:text-white">
                <p className={`cursor-pointer hover:opacity-70 ${activeTab === 'all' ? 'font-semibold' : ''}`} onClick={() => handleTabClick('all')}>all</p>
                <p>/</p>
                <p className={`cursor-pointer hover:opacity-70 ${activeTab === 'blog' ? 'font-semibold' : ''}`} onClick={() => handleTabClick('blog')}>blog</p>
                <p>/</p>
                <p className={`cursor-pointer hover:opacity-70 ${activeTab === 'video' ? 'font-semibold' : ''}`} onClick={() => handleTabClick('video')}>video</p>
            </div>
            <div className="flex flex-col gap-5">
              {activeItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((item, index) => {
                  return(
                    <div className="w-full flex flex-col" key={index}>
                       <Link to={item.type === 'blog' ? '/blog/$id' : '/video/$id'} params={{ id: item.id }}>
                          <p className="text-neutral-900 dark:text-neutral-100 tracking-tight">
                              {item.title}
                          </p>
                        </Link>
                        <p className="text-neutral-600 dark:text-neutral-400 min-w-[100px] tabular-nums text-sm">
                            {item.date}
                        </p>
                    </div>
                  )
              })}
            </div>
        </div>
    )
}
