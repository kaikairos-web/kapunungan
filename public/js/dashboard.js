document.addEventListener('DOMContentLoaded', () => {
    const totalMembersCard = document.querySelector('#page-content-wrapper .col-md-3:nth-child(1) h3');
    const totalContributionsCard = document.querySelector('#page-content-wrapper .col-md-3:nth-child(2) h3');
    const totalLoansReleasedCard = document.querySelector('#page-content-wrapper .col-md-3:nth-child(3) h3');
    const totalMoneyCollectedCard = document.querySelector('#page-content-wrapper .col-md-3:nth-child(4) h3');
    
    // Placeholder for Penalties Collected and Current Fund Balance, if cards are added later

    const monthlyContributionsChartCtx = document.getElementById('monthlyContributionsChart').getContext('2d');
    const loansOverviewChartCtx = document.getElementById('loansOverviewChart').getContext('2d');

    const fetchDashboardData = async () => {
        try {
            const response = await fetch('/api/dashboard-summary', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const { data, error } = await response.json();

            if (error) throw error;

            totalMembersCard.textContent = data.totalMembers;
            totalContributionsCard.textContent = `₱${parseFloat(data.totalContributions).toFixed(2)}`;
            totalLoansReleasedCard.textContent = `₱${parseFloat(data.totalLoansReleased).toFixed(2)}`;
            totalMoneyCollectedCard.textContent = `₱${parseFloat(data.totalMoneyCollected).toFixed(2)}`;
            // Populate other cards like penaltiesCollected and currentFundBalance if added to HTML

            // Monthly Contributions Chart
            new Chart(monthlyContributionsChartCtx, {
                type: 'bar',
                data: {
                    labels: data.monthlyContributions.labels,
                    datasets: [{
                        label: 'Monthly Contributions',
                        data: data.monthlyContributions.data,
                        backgroundColor: 'rgba(46, 204, 113, 0.6)',
                        borderColor: 'rgba(46, 204, 113, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });

            // Loans Overview Chart
            new Chart(loansOverviewChartCtx, {
                type: 'line',
                data: {
                    labels: data.loansOverview.labels,
                    datasets: [{
                        label: 'Loans Released',
                        data: data.loansOverview.released,
                        backgroundColor: 'rgba(52, 152, 219, 0.6)',
                        borderColor: 'rgba(52, 152, 219, 1)',
                        tension: 0.1
                    }, {
                        label: 'Loans Collected',
                        data: data.loansOverview.collected,
                        backgroundColor: 'rgba(231, 76, 60, 0.6)',
                        borderColor: 'rgba(231, 76, 60, 1)',
                        tension: 0.1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });

        } catch (error) {
            console.error('Error fetching dashboard data:', error.message);
        }
    };

    fetchDashboardData();
});
