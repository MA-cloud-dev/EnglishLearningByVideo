import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api';
import { message } from 'antd';

export default function Login() {
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('123456');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await login({ username, password });
            localStorage.setItem('token', data.token);
            localStorage.setItem('username', data.username);
            message.success('LOGIN SUCCESS');
            navigate('/plan/create');
        } catch (error: any) {
            message.error(error.response?.data?.error || 'LOGIN FAILED');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            maxWidth: '400px',
            margin: '100px auto',
            padding: '40px',
            border: '1px solid currentColor',
        }}>
            <h2 style={{
                fontFamily: 'var(--font-primary)',
                fontSize: '1.5rem',
                textTransform: 'uppercase',
                marginBottom: '2rem',
                letterSpacing: '0.05em'
            }}>
                SYSTEM LOGIN
            </h2>

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.8rem', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Username</label>
                    <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        style={{
                            fontFamily: 'var(--font-mono)',
                            padding: '0.8rem',
                            background: 'transparent',
                            border: '1px solid currentColor',
                            color: 'currentColor',
                            outline: 'none'
                        }}
                        required
                    />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.8rem', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Password</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        style={{
                            fontFamily: 'var(--font-mono)',
                            padding: '0.8rem',
                            background: 'transparent',
                            border: '1px solid currentColor',
                            color: 'currentColor',
                            outline: 'none'
                        }}
                        required
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        marginTop: '1rem',
                        padding: '1rem',
                        background: 'currentColor',
                        color: 'var(--bg-primary)',
                        border: 'none',
                        fontFamily: 'var(--font-primary)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.1em',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        opacity: loading ? 0.7 : 1,
                        transition: 'opacity 0.2s'
                    }}
                >
                    {loading ? 'AUTHENTICATING...' : 'ENTER'}
                </button>
            </form>
        </div>
    );
}
