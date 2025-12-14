document.addEventListener('DOMContentLoaded', () => {
    const createLoanForm = document.getElementById('createLoanForm');
    const memberSelectLoan = document.getElementById('memberSelectLoan');
    const loanAmountInput = document.getElementById('loanAmount');
    const loanDurationInput = document.getElementById('loanDuration');
    const interestRateInput = document.getElementById('interestRate');
    const monthlyInterestInput = document.getElementById('monthlyInterest');
    const totalInterestInput = document.getElementById('totalInterest');
    const totalPayableAmountInput = document.getElementById('totalPayableAmount');
    const numberOfPaymentsInput = document.getElementById('numberOfPayments');
    const paymentAmountPer15thInput = document.getElementById('paymentAmountPer15th');
    const loanFormMessage = document.getElementById('loanFormMessage');
    const loansTableBody = document.getElementById('loansTableBody');
    const exportLoansToExcelButton = document.getElementById('exportLoansToExcel');

    const MEMBER_INTEREST_RATE = 0.05; // 5% per month
    const NON_MEMBER_INTEREST_RATE = 0.10; // 10% per month

    let members = []; // To store members for interest rate calculation

    // Function to fetch members and populate the dropdown
    const fetchMembersForLoanDropdown = async () => {
        try {
            const response = await fetch('/api/members', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const { members: fetchedMembers, error } = await response.json();

            if (error) throw error;
            members = fetchedMembers;

            memberSelectLoan.innerHTML = '<option value="">-- Select Member --</option>';
            members.forEach(member => {
                const option = document.createElement('option');
                option.value = member.id;
                option.textContent = member.full_name;
                memberSelectLoan.appendChild(option);
            });
        } catch (error) {
            console.error('Error fetching members for loan dropdown:', error.message);
        }
    };

    // Function to calculate loan details
    const calculateLoanDetails = () => {
        const loanAmount = parseFloat(loanAmountInput.value) || 0;
        const loanDuration = parseInt(loanDurationInput.value) || 0;
        const selectedMemberId = memberSelectLoan.value;

        if (loanAmount === 0 || loanDuration === 0) {
            interestRateInput.value = '';
            monthlyInterestInput.value = '0.00';
            totalInterestInput.value = '0.00';
            totalPayableAmountInput.value = '0.00';
            numberOfPaymentsInput.value = '0';
            paymentAmountPer15thInput.value = '0.00';
            return;
        }

        const selectedMember = members.find(member => member.id === selectedMemberId);
        const isMember = !!selectedMember;

        const interestRate = isMember ? MEMBER_INTEREST_RATE : NON_MEMBER_INTEREST_RATE;
        interestRateInput.value = `${(interestRate * 100).toFixed(0)}% per month`;

        const monthlyInterest = loanAmount * interestRate;
        const totalInterest = monthlyInterest * loanDuration;
        const totalPayableAmount = loanAmount + totalInterest;
        const numberOfPayments = loanDuration * 2; // 2 payments per month
        const paymentAmountPer15th = totalPayableAmount / numberOfPayments;

        monthlyInterestInput.value = monthlyInterest.toFixed(2);
        totalInterestInput.value = totalInterest.toFixed(2);
        totalPayableAmountInput.value = totalPayableAmount.toFixed(2);
        numberOfPaymentsInput.value = numberOfPayments;
        paymentAmountPer15thInput.value = paymentAmountPer15th.toFixed(2);
    };

    // Event listeners for calculating loan details on input change
    loanAmountInput.addEventListener('input', calculateLoanDetails);
    loanDurationInput.addEventListener('input', calculateLoanDetails);
    memberSelectLoan.addEventListener('change', calculateLoanDetails);

    // Function to fetch and display loans
    const fetchLoans = async () => {
        try {
            const response = await fetch('/api/loans', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const { loans, error } = await response.json();

            if (error) {
                throw new Error(error.message);
            }

            loansTableBody.innerHTML = '';
            loans.forEach(loan => {
                const row = loansTableBody.insertRow();
                row.innerHTML = `
                    <td>${loan.member_full_name}</td>
                    <td>$${parseFloat(loan.loan_amount).toFixed(2)}</td>
                    <td>${loan.loan_duration_months}</td>
                    <td>${(parseFloat(loan.interest_rate) * 100).toFixed(0)}%</td>
                    <td>₱${parseFloat(loan.total_interest).toFixed(2)}</td>
                    <td>₱${parseFloat(loan.total_payable_amount).toFixed(2)}</td>
                    <td>₱${parseFloat(loan.payment_amount_per_15th).toFixed(2)}</td>
                    <td>₱${parseFloat(loan.balance_remaining).toFixed(2)}</td>
                    <td>${new Date(loan.created_at).toLocaleDateString()}</td>
                    <td>
                        <button class="btn btn-sm btn-info view-schedule" data-id="${loan.id}">View Schedule</button>
                    </td>
                `;
            });
        } catch (error) {
            console.error('Error fetching loans:', error.message);
            loanFormMessage.textContent = `Error fetching loans: ${error.message}`;
            loanFormMessage.style.color = 'red';
        }
    };

    // Handle Create Loan Form Submission
    createLoanForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const newLoan = {
            memberId: memberSelectLoan.value,
            loanAmount: parseFloat(loanAmountInput.value),
            loanDurationMonths: parseInt(loanDurationInput.value),
            interestRate: parseFloat(interestRateInput.value.replace('% per month', '')) / 100, // Convert back to decimal
            monthlyInterest: parseFloat(monthlyInterestInput.value),
            totalInterest: parseFloat(totalInterestInput.value),
            totalPayableAmount: parseFloat(totalPayableAmountInput.value),
            numberOfPayments: parseInt(numberOfPaymentsInput.value),
            paymentAmountPer15th: parseFloat(paymentAmountPer15thInput.value),
            balanceRemaining: parseFloat(totalPayableAmountInput.value) // Initial balance is total payable
        };

        try {
            const response = await fetch('/api/loans', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                },
                body: JSON.stringify(newLoan),
            });

            const { data, error } = await response.json();

            if (error) {
                throw new Error(error.message);
            }

            loanFormMessage.textContent = 'Loan created successfully!';
            loanFormMessage.style.color = 'green';
            createLoanForm.reset();
            calculateLoanDetails(); // Reset calculated fields
            fetchLoans(); // Refresh the list of loans
        } catch (error) {
            loanFormMessage.textContent = `Error creating loan: ${error.message}`;
            loanFormMessage.style.color = 'red';
            console.error('Error creating loan:', error.message);
        }
    });

    // Initial fetches when the page loads
    fetchMembersForLoanDropdown();
    fetchLoans();

    // Export to Excel functionality
    exportLoansToExcelButton.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/loans/export-excel', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = 'loans.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            alert('Loans data exported to Excel successfully!');
        } catch (error) {
            console.error('Error exporting loans to Excel:', error);
            alert('Failed to export loans data to Excel.');
        }
    });
});
