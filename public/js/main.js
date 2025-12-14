document.addEventListener('DOMContentLoaded', () => {
    // Client-side authentication check for protected pages
    const protectedPaths = ['dashboard.html', 'members.html', 'contributions.html', 'loans.html', 'payments.html'];
    const currentPath = window.location.pathname.split('/').pop();

    if (protectedPaths.includes(currentPath)) {
        const token = localStorage.getItem('supabase.auth.token');
        if (!token) {
            window.location.href = '/login.html';
            return; // Stop further execution
        }
    }

    var el = document.getElementById("wrapper");
    var toggleButton = document.getElementById("menu-toggle");

    if (toggleButton) {
        toggleButton.onclick = function () {
            el.classList.toggle("toggled");
        };
    }

    // Logout functionality
    const logoutButtons = document.querySelectorAll('#logoutButton, #logoutButtonDropdown');
    logoutButtons.forEach(button => {
        button.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                const response = await fetch('/api/auth/signout', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                    }
                });
                const { error } = await response.json();

                if (error) {
                    console.error('Logout API error:', error.message);
                    // Even if API logout fails, clear token and redirect client-side
                }

                localStorage.removeItem('supabase.auth.token');
                window.location.href = '/login.html';
            } catch (error) {
                console.error('Logout network error:', error.message);
                localStorage.removeItem('supabase.auth.token'); // Ensure token is cleared
                window.location.href = '/login.html'; // Redirect regardless of network error
            }
        });
    });

    // Highlight active sidebar link
    const sidebarLinks = document.querySelectorAll('#sidebar-wrapper .list-group-item');
    sidebarLinks.forEach(link => {
        const linkHref = link.getAttribute('href');
        if (linkHref === currentPath) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
});
