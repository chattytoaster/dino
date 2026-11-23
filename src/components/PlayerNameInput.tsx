import React, { useEffect, useRef, useState } from 'react';

export interface PlayerNameInputProps {
  value: string;
  onChange: (name: string) => void;
}

export const PlayerNameInput: React.FC<PlayerNameInputProps> = React.memo(({ value, onChange }) => {
  const [inputValue, setInputValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setInputValue(value);
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    setInputValue(nextVal);
    onChange(nextVal);
  };

  return (
    <div className="input-card">
      <label htmlFor="playerNameInput" className="input-label">
        Имя игрока:
      </label>
      <input
        ref={inputRef}
        type="text"
        id="playerNameInput"
        className="player-input"
        maxLength={24}
        placeholder="Имя игрока..."
        autoComplete="off"
        value={inputValue}
        onChange={handleChange}
      />
    </div>
  );
});

PlayerNameInput.displayName = 'PlayerNameInput';
