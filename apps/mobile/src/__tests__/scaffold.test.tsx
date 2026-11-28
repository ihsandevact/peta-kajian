import { colors } from '@peta-kajian/ui-tokens';
import { render, screen } from '@testing-library/react-native';

import ScaffoldScreen from '@/app/index';
import { NAV_THEME } from '@/lib/theme';

describe('mobile scaffold', () => {
  it('builds navigation themes from the shared tokens', () => {
    expect(NAV_THEME.light.colors.primary).toBe(colors.light.primary);
    expect(NAV_THEME.dark.colors.background).toBe(colors.dark.background);
  });

  it('renders the scaffold screen with the animated live badge', async () => {
    await render(<ScaffoldScreen />);
    expect(screen.getByText('Peta Kajian')).toBeTruthy();
    expect(screen.getByText('LIVE SEKARANG')).toBeTruthy();
    expect(screen.getByTestId('live-pulse')).toBeTruthy();
  });
});
