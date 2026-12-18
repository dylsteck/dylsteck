import appsJson from './apps.json'

export type App = {
  name: string
  imageUrl: string
  url: string
  hidden?: boolean
}

export const apps: App[] = appsJson
