import { allGalleryItems } from 'app/components/gallery/items'
import { parsePostFile } from 'app/content/document'
import type { PostMetadata } from 'app/content/types'
import { GalleryItemType } from 'app/types'

const blogPostFiles = import.meta.glob('./posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const extraMarkdownFiles = import.meta.glob('../../*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function slugFromPath(filePath: string) {
  const fileName = filePath.split('/').pop() ?? filePath
  return fileName.replace(/\.md$/, '')
}

export function getBlogPosts() {
  return Object.entries(blogPostFiles).map(([filePath, rawContent]) => {
    const parsed = parsePostFile(rawContent)
    return {
      metadata: parsed.metadata satisfies PostMetadata,
      slug: slugFromPath(filePath),
      content: parsed.content,
      blocks: parsed.blocks,
      frontmatterRaw: parsed.frontmatterRaw,
    }
  })
}

export function getPublishedBlogPosts() {
  return getBlogPosts().filter((post) => post.metadata.status !== 'draft')
}

export function getRootMarkdownFiles() {
  return Object.entries(extraMarkdownFiles)
    .map(([filePath, content]) => ({
      path: slugFromPath(filePath) + '.md',
      content,
    }))
    .sort((a, b) => a.path.localeCompare(b.path))
}

export function formatDate(date: string, includeRelative = false) {
  let currentDate = new Date()
  if (!date.includes('T')) {
    date = `${date}T00:00:00`
  }
  let targetDate = new Date(date)

  let yearsAgo = currentDate.getFullYear() - targetDate.getFullYear()
  let monthsAgo = currentDate.getMonth() - targetDate.getMonth()
  let daysAgo = currentDate.getDate() - targetDate.getDate()

  let formattedDate = ''

  if (yearsAgo > 0) {
    formattedDate = `${yearsAgo}y ago`
  } else if (monthsAgo > 0) {
    formattedDate = `${monthsAgo}mo ago`
  } else if (daysAgo > 0) {
    formattedDate = `${daysAgo}d ago`
  } else {
    formattedDate = 'Today'
  }

  let fullDate = targetDate.toLocaleString('en-us', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  if (!includeRelative) {
    return fullDate
  }

  return `${fullDate} (${formattedDate})`
}

// Process MDX components in markdown content (Tweet, Cast, Gallery)
export function processMarkdownComponents(content: string): string {
  let processed = content;

  // Replace Tweet components with text references
  processed = processed.replace(/<Tweet\s+id="([^"]+)"\s*\/>/g, (match, id) => {
    return `[Tweet: https://x.com/x/status/${id}]`;
  });

  processed = processed.replace(/<YouTube\s+id="([^"]+)"\s*\/>/g, (match, id) => {
    return `[Video: https://www.youtube.com/watch?v=${id}]`;
  });

  processed = processed.replace(/<Comparison\s+([^>]*?)\/>/g, (match, attrs) => {
    const read = (name: string) => attrs.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? ''
    const beforeLabel = read('beforeLabel') || 'Before'
    const afterLabel = read('afterLabel') || 'After'
    return `${beforeLabel}: ${read('before')}\n\n${afterLabel}: ${read('after')}`
  });

  // Replace Cast components with text references
  processed = processed.replace(/<Cast\s+url="([^"]+)"\s*\/>/g, (match, url) => {
    return `[Cast: ${url}]`;
  });

  // Convert Gallery components to markdown format
  processed = processed.replace(/<Gallery\s+id="([^"]+)"\s*\/>/g, (match, id) => {
    const gallery = allGalleryItems.find((item) => item.id === id);
    if (!gallery) {
      return ''; // Return empty if gallery not found
    }

    // Group items by type
    const itemsByType = new Map<string, Array<{ title: string; url: string }>>();
    
    gallery.items.forEach((item) => {
      const typeName = item.type; // item.type is already the enum value string (e.g., "Article")
      if (!itemsByType.has(typeName)) {
        itemsByType.set(typeName, []);
      }
      itemsByType.get(typeName)!.push({ title: item.title, url: item.url });
    });

    // Sort types alphabetically
    const sortedTypes = Array.from(itemsByType.keys()).sort();

    // Build markdown
    let markdown = `${gallery.name}\n${gallery.description}\n\n`;

    sortedTypes.forEach((typeName) => {
      // Pluralize category name (e.g., "Article" -> "Articles", "NFT" -> "NFTs", "Music" stays "Music")
      const pluralName = typeName === 'NFT' ? 'NFTs' : typeName === 'Music' ? 'Music' : `${typeName}s`;
      markdown += `${pluralName}\n`;
      const items = itemsByType.get(typeName)!;
      // Sort items alphabetically by title
      items.sort((a, b) => a.title.localeCompare(b.title));
      items.forEach((item) => {
        markdown += `- [${item.title}](${item.url})\n`;
      });
      markdown += '\n';
    });

    return markdown.trim();
  });

  return processed;
}
