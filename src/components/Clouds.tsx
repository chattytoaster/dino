import React from 'react';

export const Clouds: React.FC = React.memo(() => {
  return (
    <>
      <div className="cloud cloud-one" />
      <div className="cloud cloud-two" />
    </>
  );
});

Clouds.displayName = 'Clouds';
