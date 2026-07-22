const sceneImageModules = import.meta.glob('../../assets/images/scenes/**/*.{png,jpg,jpeg,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const sceneImageUrls = Object.fromEntries(
  Object.entries(sceneImageModules).map(([modulePath, url]) => [
    modulePath.replace(/^\.\.\/\.\.\//, ''),
    url,
  ]),
)

export function resolveSceneImageUrl(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') return null
  if (/^(https?:)?\/\//.test(imagePath) || imagePath.startsWith('data:')) return imagePath
  return sceneImageUrls[imagePath.replace(/^\.?\//, '')] || null
}
