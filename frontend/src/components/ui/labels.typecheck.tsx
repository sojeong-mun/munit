import { IconButton } from './IconButton';
import { Fab } from './Fab';

export function verifyButtonLabels() {
  // @ts-expect-error 접근 가능한 이름 없이 아이콘 버튼을 만들 수 없다.
  const unnamedIcon = <IconButton>{null}</IconButton>;
  // @ts-expect-error FAB도 이름이 필수다.
  const unnamedFab = <Fab>{null}</Fab>;
  // @ts-expect-error 두 이름 API를 동시에 지정할 수 없다.
  const doubleLabel = <IconButton label="설정" aria-label="설정">{null}</IconButton>;
  return [unnamedIcon, unnamedFab, doubleLabel];
}
