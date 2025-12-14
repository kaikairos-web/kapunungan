document.addEventListener('DOMContentLoaded', () => {
    const addContributionForm = document.getElementById('addContributionForm');
    const memberSelect = document.getElementById('memberSelect');
    const contributionMonthInput = document.getElementById('contributionMonth');
    const paidAmountInput = document.getElementById('paidAmount');
    const datePaidInput = document.getElementById('datePaid');
    const penaltyAmountInput = document.getElementById('penaltyAmount');
    const totalAmountInput = document.getElementById('totalAmount');
    const contributionFormMessage = document.getElementById('contributionFormMessage');

    const PENALTY_DAY = 17;
    const PENALTY_RATE = 0.03; // 3%

    // Function to fetch members and populate the dropdown
    const fetchMembersForDropdown = async () => {
        try {
            const response = await fetch('/api/members', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const { members, error } = await response.json();

            if (error) throw error;

            memberSelect.innerHTML = '<option value="">-- Select Member --</option>';
            members.forEach(member => {
                const option = document.createElement('option');
                option.value = member.id;
                option.textContent = member.full_name;
                memberSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error fetching members for dropdown:', error.message);
        }
    };

    // Function to calculate penalty and total amount
    const calculateAmounts = () => {
        const paidAmount = parseFloat(paidAmountInput.value) || 0;
        const datePaid = datePaidInput.value;
        const contributionMonth = contributionMonthInput.value;

        let penalty = 0;
        if (datePaid && contributionMonth) {
            const paidDate = new Date(datePaid + 'T00:00:00'); // Ensure UTC for consistent comparison
            const monthEndDay = new Date(contributionMonth + '-01T00:00:00');
            monthEndDay.setDate(PENALTY_DAY + 1); // Set to 18th for comparison

            if (paidDate.getTime() > monthEndDay.getTime()) {
                penalty = paidAmount * PENALTY_RATE;
            }
        }
        
        penaltyAmountInput.value = penalty.toFixed(2);
        totalAmountInput.value = (paidAmount + penalty).toFixed(2);
    };

    // Event listeners for calculating amounts on input change
    paidAmountInput.addEventListener('input', calculateAmounts);
    datePaidInput.addEventListener('change', calculateAmounts);
    contributionMonthInput.addEventListener('change', calculateAmounts);

    // Function to fetch and display contributions
    // Handle Add Contribution Form Submission
    addContributionForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const newContribution = {
            memberId: memberSelect.value,
            contributionMonth: contributionMonthInput.value + '-01', // Standardize to first day of month
            paidAmount: parseFloat(paidAmountInput.value),
            datePaid: datePaidInput.value,
            penalty: parseFloat(penaltyAmountInput.value),
        };

        try {
            const response = await fetch('/api/contributions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                },
                body: JSON.stringify(newContribution),
            });

            const { data, error } = await response.json();

            if (error) {
                throw new Error(error.message);
            }

            contributionFormMessage.textContent = 'Contribution recorded successfully!';
            contributionFormMessage.style.color = 'green';
            addContributionForm.reset();
            penaltyAmountInput.value = '0.00'; // Reset calculated fields
            totalAmountInput.value = '0.00';
        } catch (error) {
            contributionFormMessage.textContent = `Error recording contribution: ${error.message}`;
            contributionFormMessage.style.color = 'red';
            console.error('Error recording contribution:', error.message);
        }
    });

    // Initial fetches when the page loads
    fetchMembersForDropdown();

});
