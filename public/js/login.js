document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerLink = document.getElementById('registerLink');
    const messageDiv = document.getElementById('message');

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        try {
            const response = await fetch('/api/auth/signin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const responseData = await response.json();

            if (responseData.error) throw new Error(responseData.error.message);

            localStorage.setItem('supabase.auth.token', responseData.accessToken);
            messageDiv.textContent = 'Login successful!';
            messageDiv.style.color = 'green';
            window.location.href = '/dashboard.html';
        } catch (error) {
            messageDiv.textContent = error.message;
            messageDiv.style.color = 'red';
            console.error('Login error:', error.message);
        }
    });

    registerLink.addEventListener('click', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        if (!email || !password) {
            messageDiv.textContent = 'Please enter email and password for registration.';
            messageDiv.style.color = 'red';
            return;
        }

        try {
            const response = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const { data, error } = await response.json();

            if (error) throw new Error(error.message);

            messageDiv.textContent = 'Registration successful! Please check your email to confirm.';
            messageDiv.style.color = 'green';
        } catch (error) {
            messageDiv.textContent = error.message;
            messageDiv.style.color = 'red';
            console.error('Registration error:', error.message);
        }
    });
});
