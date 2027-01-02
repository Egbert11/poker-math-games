import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { GAMES_CATALOG } from './data/gamesCatalog';

describe('App lobby and 13 games navigation', () => {
  beforeEach(() => localStorage.clear());

  it('renders lobby with all 13 games, kvlab link, category tabs, and mute toggle', () => {
    render(<App />);

    expect(screen.getByText('扑克牌数感乐园')).toBeInTheDocument();

    const backLink = screen.getByRole('link', { name: /返回游戏乐园/ });
    expect(backLink).toHaveAttribute('target', '_top');
    expect(backLink).toHaveAttribute('href', 'https://game.kvlab.cn/?zone=play');

    for (const game of GAMES_CATALOG) {
      expect(screen.getByText(game.title)).toBeInTheDocument();
    }

    // Category filter works
    const tabs = within(screen.getByRole('navigation', { name: '游戏分类' }));
    fireEvent.click(tabs.getByRole('button', { name: /运算挑战/ }));
    expect(screen.getByText('凑十游戏')).toBeInTheDocument();
    expect(screen.queryByText('排火车')).not.toBeInTheDocument();

    fireEvent.click(tabs.getByRole('button', { name: /全部游戏/ }));
    expect(screen.getByText('排火车')).toBeInTheDocument();

    // Mute button toggles
    const muteBtn = screen.getByRole('button', { name: /一键静音/ });
    fireEvent.click(muteBtn);
    expect(screen.getByRole('button', { name: /开启声音和语音/ })).toBeInTheDocument();
  });

  it('can enter every one of the 13 games and return to lobby', () => {
    render(<App />);

    for (const game of GAMES_CATALOG) {
      fireEvent.click(screen.getByText(game.title));
      expect(screen.getByRole('button', { name: '返回游戏大厅' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '返回游戏大厅' }));
      expect(screen.getByText('扑克牌数感乐园')).toBeInTheDocument();
    }
  });

  it('preserves music preferences between the lobby, a game and a reload', () => {
    const music = () => screen.getByRole('button', { name: '背景音乐' });
    const volume = () => screen.getByRole('slider', { name: '背景音乐音量' });
    const app = render(<App />);
    expect(music()).toHaveAttribute('aria-pressed', 'true');
    expect(volume()).toHaveValue('25');

    fireEvent.change(volume(), { target: { value: '40' } });
    fireEvent.click(screen.getByText('排火车'));
    expect(volume()).toHaveValue('40');
    fireEvent.click(music());
    expect(music()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('slider', { name: '背景音乐音量' })).toBeNull();

    app.unmount();
    render(<App />);
    expect(music()).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(music());
    expect(volume()).toHaveValue('40');
  });
});
