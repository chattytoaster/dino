import React from 'react';

export interface PlayerNameInputProps {
  value: string;
  onChange: (name: string) => void;
}

export const PlayerNameInput: React.FC<PlayerNameInputProps> = React.memo(({ value, onChange }) => {
  return (
    <div className="input-card">
      <label htmlFor="playerNameInput" className="input-label">
        Имя игрока:
      </label>
      <input
        type="text"
        id="playerNameInput"
        className="player-input"
        maxLength={24}
        placeholder="Имя игрока..."
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
});

PlayerNameInput.displayName = 'PlayerNameInput';
