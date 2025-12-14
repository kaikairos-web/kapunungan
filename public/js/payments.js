document.addEventListener('DOMContentLoaded', () => {
    const recordPaymentForm = document.getElementById('recordPaymentForm');
    const loanSelect = document.getElementById('loanSelect');
    const currentBalanceInput = document.getElementById('currentBalance');
    const paymentAmountInput = document.getElementById('paymentAmount');
    const paymentDateInput = document.getElementById('paymentDate');
    const paymentPenaltyInput = document.getElementById('paymentPenalty');
    const newBalanceInput = document.getElementById('newBalance');
    const paymentFormMessage = document.getElementById('paymentFormMessage');
    const paymentsTableBody = document.getElementById('paymentsTableBody');
    const exportPaymentsToExcelButton = document.getElementById('exportPaymentsToExcel');

    const PENALTY_DAY = 17;
    const PENALTY_RATE = 0.03; // 3%

    let loans = []; // To store loans for balance and calculations

    // Function to fetch loans and populate the dropdown
    const fetchLoansForDropdown = async () => {
        try {
            const response = await fetch('/api/loans', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const { loans: fetchedLoans, error } = await response.json();

            if (error) throw error;
            loans = fetchedLoans;

            loanSelect.innerHTML = '<option value="">-- Select Loan --</option>';
            loans.forEach(loan => {
                const option = document.createElement('option');
                option.value = loan.id;
                option.textContent = `Loan ID: ${loan.id.substring(0, 8)}... - ${loan.member_full_name} (₱${parseFloat(loan.balance_remaining).toFixed(2)} remaining)`;
                loanSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error fetching loans for dropdown:', error.message);
        }
    };

    // Function to update balance and calculate penalty
    const updateBalanceAndPenalty = () => {
        const selectedLoan = loans.find(loan => loan.id === loanSelect.value);
        if (!selectedLoan) {
            currentBalanceInput.value = '0.00';
            paymentPenaltyInput.value = '0.00';
            newBalanceInput.value = '0.00';
            return;
        }

        const currentBalance = parseFloat(selectedLoan.balance_remaining);
        const paymentAmount = parseFloat(paymentAmountInput.value) || 0;
        const paymentDate = paymentDateInput.value;

        let penalty = 0;
        if (paymentDate) {
            const paidDate = new Date(paymentDate + 'T00:00:00'); // Ensure UTC for consistent comparison
            const dayOfMonth = paidDate.getDate();

            if (dayOfMonth > PENALTY_DAY) {
                penalty = paymentAmount * PENALTY_RATE;
            }
        }

        const totalPaymentWithPenalty = paymentAmount + penalty;
        const newBalance = currentBalance - totalPaymentWithPenalty;

        currentBalanceInput.value = currentBalance.toFixed(2);
        paymentPenaltyInput.value = penalty.toFixed(2);
        newBalanceInput.value = newBalance.toFixed(2);
    };

    // Event listeners for updating calculations
    loanSelect.addEventListener('change', updateBalanceAndPenalty);
    paymentAmountInput.addEventListener('input', updateBalanceAndPenalty);
    paymentDateInput.addEventListener('change', updateBalanceAndPenalty);

    // Function to fetch and display payments
    const fetchPayments = async () => {
        try {
            const response = await fetch('/api/payments', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const { payments, error } = await response.json();

            if (error) {
                throw new Error(error.message);
            }

            paymentsTableBody.innerHTML = '';
            payments.forEach(payment => {
                const row = paymentsTableBody.insertRow();
                row.innerHTML = `
                    <td>${payment.loan_id.substring(0, 8)}...</td>
                    <td>${payment.member_full_name}</td>
                    <td>${new Date(payment.payment_date).toLocaleDateString()}</td>
                    <td>₱${parseFloat(payment.amount_paid).toFixed(2)}</td>
                    <td>₱${parseFloat(payment.penalty).toFixed(2)}</td>
                    <td>₱${parseFloat(payment.new_balance).toFixed(2)}</td>
                `;
            });
        } catch (error) {
            console.error('Error fetching payments:', error.message);
            paymentFormMessage.textContent = `Error fetching payments: ${error.message}`;
            paymentFormMessage.style.color = 'red';
        }
    };

    // Handle Record Payment Form Submission
    recordPaymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const selectedLoan = loans.find(loan => loan.id === loanSelect.value);
        if (!selectedLoan) {
            paymentFormMessage.textContent = 'Please select a valid loan.';
            paymentFormMessage.style.color = 'red';
            return;
        }

        const paymentData = {
            loanId: loanSelect.value,
            amountPaid: parseFloat(paymentAmountInput.value),
            paymentDate: paymentDateInput.value,
            penalty: parseFloat(paymentPenaltyInput.value),
            newBalance: parseFloat(newBalanceInput.value),
            currentLoanBalance: parseFloat(currentBalanceInput.value) // Pass current balance for backend validation/update
        };

        try {
            const response = await fetch('/api/payments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                },
                body: JSON.stringify(paymentData),
            });

            const { data, error } = await response.json();

            if (error) {
                throw new Error(error.message);
            }

            paymentFormMessage.textContent = 'Payment recorded successfully!';
            paymentFormMessage.style.color = 'green';
            recordPaymentForm.reset();
            // Reset calculated fields
            currentBalanceInput.value = '0.00';
            paymentPenaltyInput.value = '0.00';
            newBalanceInput.value = '0.00';
            fetchLoansForDropdown(); // Refresh loans to update balances in dropdown
            fetchPayments(); // Refresh payment history
        } catch (error) {
            paymentFormMessage.textContent = `Error recording payment: ${error.message}`;
            paymentFormMessage.style.color = 'red';
            console.error('Error recording payment:', error.message);
        }
    });

    // Initial fetches when the page loads
    fetchLoansForDropdown();
    fetchPayments();

    // Export to Excel functionality
    exportPaymentsToExcelButton.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/payments/export-excel', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
                }
            });
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = 'payments.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            alert('Payments data exported to Excel successfully!');
        } catch (error) {
            console.error('Error exporting payments to Excel:', error);
            alert('Failed to export payments data to Excel.');
        }
    });
});
