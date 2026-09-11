import { PixelSprite, type PixelSpriteProps } from './PixelSprite';
import { mascotOf, type ThemeId } from './mascots';

export interface ThemeMascotProps extends Omit<PixelSpriteProps, 'rows' | 'tip'> {
  /** 보통 useThemeStore의 현재 theme. 미리보기에서는 해당 테마 id */
  theme: ThemeId;
}

/** 테마 → 마스코트 파생. 색은 조상 요소의 data-theme을 따른다 */
export function ThemeMascot({ theme, ...rest }: ThemeMascotProps) {
  const m = mascotOf(theme);
  return <PixelSprite rows={m.rows} tip={m.tip} {...rest} />;
}
