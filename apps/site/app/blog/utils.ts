const extraMarkdownFiles = import.meta.glob('../../../../*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function slugFromPath(filePath: string) {
  const fileName = filePath.split('/').pop() ?? filePath
  return fileName.replace(/\.md$/, '')
}

export function getRootMarkdownFiles() {
  return Object.entries(extraMarkdownFiles)
    .map(([filePath, content]) => ({
      path: slugFromPath(filePath) + '.md',
      content,
    }))
    .sort((a, b) => a.path.localeCompare(b.path))
}
