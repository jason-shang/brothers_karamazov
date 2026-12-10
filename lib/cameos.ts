export function getCameoAvatarUrl(avatarUrl: string): string {
  return avatarUrl.replace("/static/avatars/", "/static/avatars/cameo/");
}
