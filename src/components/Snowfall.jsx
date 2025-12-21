import { useEffect, useState } from 'react';

const Snowfall = () => {
    const [snowflakes, setSnowflakes] = useState([]);

    useEffect(() => {
        const createSnowflake = () => {
            const id = Math.random().toString(36).substr(2, 9);
            const size = Math.random() * 5 + 2 + 'px';
            const left = Math.random() * 100 + 'vw';
            const duration = Math.random() * 5 + 5 + 's';
            const opacity = Math.random();

            const newSnowflake = { id, size, left, duration, opacity };
            setSnowflakes(prev => [...prev.slice(-50), newSnowflake]);
        };

        const interval = setInterval(createSnowflake, 200);
        return () => clearInterval(interval);
    }, []);

    return (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 1 }}>
            {snowflakes.map(snow => (
                <div
                    key={snow.id}
                    className="snowflake"
                    style={{
                        width: snow.size,
                        height: snow.size,
                        left: snow.left,
                        animationDuration: snow.duration,
                        opacity: snow.opacity,
                    }}
                />
            ))}
        </div>
    );
};

export default Snowfall;
