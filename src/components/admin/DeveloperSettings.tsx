// DeveloperSettings.tsx

import React, { useState, useEffect } from 'react';
import { getCurrentUserApiKeys, updateApiKey } from 'api';

const DeveloperSettings = () => {
    const [keyName, setKeyName] = useState('');
    const [monthlyQuota, setMonthlyQuota] = useState(0);
    const [expiresAt, setExpiresAt] = useState('');
    const [error, setError] = useState('');
    const [validationError, setValidationError] = useState('');

    useEffect(() => {
        // Fetch the current user's API keys
        const fetchApiKeys = async () => {
            try {
                const keys = await getCurrentUserApiKeys();
                // Handle keys as needed
            } catch (err) {
                console.error('Error fetching API keys:', err);
                setError('Could not fetch API keys. Please try again later.');
            }
        };
        fetchApiKeys();
    }, []);

    const validateKeyName = (name) => {
        const regex = /^[a-zA-Z0-9]{3,}$/;
        return regex.test(name);
    };

    const handleGenerateKey = async () => {
        // Validate the key name
        if (!validateKeyName(keyName)) {
            setValidationError('Key name must be at least 3 characters long and contain no special characters.');
            return;
        }

        try {
            const response = await updateApiKey({
                p_name: keyName,
                p_monthly_quota: monthlyQuota,
                p_expires_at: expiresAt
            });

            const { api_key, key_id } = response;
            // Handle success, e.g. update UI or show message to user
            setError('');
            setKeyName('');
            // Auto-focus key name input
            document.getElementById('key-name-input').focus();
        } catch (err) {
            console.error('Error generating API key:', err);
            setError('Error generating API key. Please check your input and try again.');
        }
    };

    return (
        <div>
            <h1>Developer Settings</h1>
            {error && <div className="error-message">{error}</div>}
            {validationError && <div className="validation-error">{validationError}</div>}
            <input
                id="key-name-input"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="Enter Key Name"
            />
            <input
                type="number"
                value={monthlyQuota}
                onChange={(e) => setMonthlyQuota(parseInt(e.target.value))}
                placeholder="Monthly Quota"
            />
            <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                placeholder="Expires At"
            />
            <button onClick={handleGenerateKey}>Generate API Key</button>
        </div>
    );
};

export default DeveloperSettings;