const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const { supabase } = require('./supabase');
const { exportDataToExcel } = require('./excel');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));

// Route to serve login.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public', 'login.html'));
});

// Middleware to protect routes
const protectRoute = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ error: { message: 'No access token provided. Please log in.' } });
        } else {
            // For direct page requests, redirect to login
            return res.redirect('/login.html');
        }
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data || !data.user) {
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ error: { message: 'Invalid or expired token. Please log in again.' } });
        } else {
            // For direct page requests, redirect to login
            return res.redirect('/login.html');
        }
    }
    req.user = data.user;
    next();
};

// Apply route protection to all main HTML pages
app.get('/dashboard.html', protectRoute, (req, res) => {
    res.sendFile(path.join(__dirname, '../public', 'dashboard.html'));
});

app.get('/members.html', protectRoute, (req, res) => {
    res.sendFile(path.join(__dirname, '../public', 'members.html'));
});

app.get('/contributions.html', protectRoute, (req, res) => {
    res.sendFile(path.join(__dirname, '../public', 'contributions.html'));
});

app.get('/loans.html', protectRoute, (req, res) => {
    res.sendFile(path.join(__dirname, '../public', 'loans.html'));
});

app.get('/payments.html', protectRoute, (req, res) => {
    res.sendFile(path.join(__dirname, '../public', 'payments.html'));
});

// Admin Signup
app.post('/api/auth/signup', async (req, res) => {
    const { email, password } = req.body;
    console.log('Attempting admin signup for email:', email);
    try {
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password,
        });

        if (error) {
            console.error('Supabase signup error:', error.message);
            throw error;
        }
        console.log('Supabase signup successful for:', email, 'Data:', data);
        res.status(200).json({ data });
    } catch (error) {
        console.error('Admin signup failed for email:', email, 'Error:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// Admin Signin
app.post('/api/auth/signin', async (req, res) => {
    const { email, password } = req.body;
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password,
        });

        if (error) throw error;
        res.status(200).json({ accessToken: data.session.access_token });
    } catch (error) {
        res.status(500).json({ error: { message: error.message } });
    }
});

// Admin Logout
app.post('/api/auth/signout', protectRoute, async (req, res) => {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        res.status(200).json({ message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to add a new member
app.post('/api/members', protectRoute, async (req, res) => {
    const { fullName, address, contactNumber, gender, dateRegistered, monthlyShareAmount } = req.body;

    // Input validation
    if (!fullName || !dateRegistered || !monthlyShareAmount) {
        return res.status(400).json({ error: { message: 'Full Name, Date Registered, and Monthly Share Amount are required.' } });
    }

    try {
        const { data, error } = await supabase
            .from('members')
            .insert([{ 
                full_name: fullName,
                address: address,
                contact_number: contactNumber,
                gender: gender,
                date_registered: dateRegistered,
                monthly_share_amount: monthlyShareAmount
            }])
            .select();

        if (error) throw error;
        res.status(201).json({ data });
    } catch (error) {
        console.error('Error adding member:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to get all members
app.get('/api/members', protectRoute, async (req, res) => {
    try {
        const { data: members, error } = await supabase
            .from('members')
            .select('*');

        if (error) throw error;
        res.status(200).json({ members });
    } catch (error) {
        console.error('Error fetching members:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to export members to Excel
app.get('/api/members/export-excel', protectRoute, async (req, res) => {
    try {
        const { data: members, error } = await supabase
            .from('members')
            .select('*');

        if (error) throw error;

        const excelBuffer = exportDataToExcel(members, 'Members', 'members.xlsx');

        res.setHeader('Content-Disposition', 'attachment; filename=members.xlsx');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(excelBuffer);

    } catch (error) {
        console.error('Error exporting members to Excel:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to get all members (for dropdowns, etc.)
app.get('/api/members-dropdown', protectRoute, async (req, res) => {
    try {
        const { data: members, error } = await supabase
            .from('members')
            .select('id, full_name');

        if (error) throw error;
        res.status(200).json({ members });
    } catch (error) {
        console.error('Error fetching members for dropdown:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to add a new contribution
app.post('/api/contributions', protectRoute, async (req, res) => {
    const { memberId, contributionMonth, paidAmount, datePaid, penalty } = req.body;

    // Input validation
    if (!memberId || !contributionMonth || !paidAmount || !datePaid) {
        return res.status(400).json({ error: 'Member, Contribution Month, Paid Amount, and Date Paid are required.' });
    }

    // Check for duplicate contribution for the same member in the same month
    const { data: existingContribution, error: existingError } = await supabase
        .from('contributions')
        .select('id')
        .eq('member_id', memberId)
        .eq('month', contributionMonth)
        .single();

    if (existingError && existingError.code !== 'PGRST116') { // PGRST116 means no rows found
        console.error('Error checking for existing contribution:', existingError.message);
        return res.status(500).json({ error: existingError.message });
    }

    if (existingContribution) {
        return res.status(409).json({ error: 'Contribution for this member in this month already exists.' });
    }

    try {
        const { data, error } = await supabase
            .from('contributions')
            .insert([{ 
                member_id: memberId,
                month: contributionMonth,
                paid_amount: paidAmount,
                date_paid: datePaid,
                penalty: penalty
            }])
            .select();

        if (error) throw error;
        res.status(201).json({ data });
    } catch (error) {
        console.error('Error adding contribution:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to get all contributions
app.get('/api/contributions', protectRoute, async (req, res) => {
    try {
        const { data: contributions, error } = await supabase
            .from('contributions')
            .select(`
                *,
                members (full_name)
            `);

        if (error) throw error;

        const formattedContributions = contributions.map(c => ({
            ...c,
            member_full_name: c.members.full_name
        }));

        res.status(200).json({ contributions: formattedContributions });
    } catch (error) {
        console.error('Error fetching contributions:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to export contributions to Excel
app.get('/api/contributions/export-excel', protectRoute, async (req, res) => {
    try {
        const { data: contributions, error } = await supabase
            .from('contributions')
            .select(`
                *,
                members (full_name)
            `);

        if (error) throw error;

        const formattedContributions = contributions.map(c => ({
            'Member Name': c.members.full_name,
            'Month': new Date(c.month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }),
            'Paid Amount': parseFloat(c.paid_amount).toFixed(2),
            'Penalty': parseFloat(c.penalty).toFixed(2),
            'Date Paid': new Date(c.date_paid).toLocaleDateString()
        }));

        const excelBuffer = exportDataToExcel(formattedContributions, 'Contributions', 'contributions.xlsx');

        res.setHeader('Content-Disposition', 'attachment; filename=contributions.xlsx');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(excelBuffer);

    } catch (error) {
        console.error('Error exporting contributions to Excel:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

app.post('/api/loans', protectRoute, async (req, res) => {
    const { memberId, loanAmount, loanDurationMonths, interestRate, monthlyInterest, totalInterest, totalPayableAmount, numberOfPayments, paymentAmountPer15th, balanceRemaining } = req.body;

    // Input validation
    if (!memberId || !loanAmount || !loanDurationMonths || !interestRate || !monthlyInterest || !totalInterest || !totalPayableAmount || !numberOfPayments || !paymentAmountPer15th || !balanceRemaining) {
        return res.status(400).json({ error: 'All loan fields are required.' });
    }

    try {
        const { data, error } = await supabase
            .from('loans')
            .insert([{ 
                member_id: memberId,
                loan_amount: loanAmount,
                loan_duration_months: loanDurationMonths,
                interest_rate: interestRate,
                monthly_interest: monthlyInterest,
                total_interest: totalInterest,
                total_payable_amount: totalPayableAmount,
                number_of_payments: numberOfPayments,
                payment_amount_per_15th: paymentAmountPer15th,
                balance_remaining: balanceRemaining
            }])
            .select();

        if (error) throw error;
        res.status(201).json({ data });
    } catch (error) {
        console.error('Error creating loan:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to get all loans
app.get('/api/loans', protectRoute, async (req, res) => {
    try {
        const { data: loans, error } = await supabase
            .from('loans')
            .select(`
                *,
                members (full_name)
            `);

        if (error) throw error;

        const formattedLoans = loans.map(loan => ({
            ...loan,
            member_full_name: loan.members.full_name
        }));

        res.status(200).json({ loans: formattedLoans });
    } catch (error) {
        console.error('Error fetching loans:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to export loans to Excel
app.get('/api/loans/export-excel', protectRoute, async (req, res) => {
    try {
        const { data: loans, error } = await supabase
            .from('loans')
            .select(`
                *,
                members (full_name)
            `);

        if (error) throw error;

        const formattedLoans = loans.map(loan => ({
            'Member Name': loan.members.full_name,
            'Loan Amount': parseFloat(loan.loan_amount).toFixed(2),
            'Loan Duration (Months)': loan.loan_duration_months,
            'Interest Rate': `${(parseFloat(loan.interest_rate) * 100).toFixed(0)}%`,
            'Monthly Interest': parseFloat(loan.monthly_interest).toFixed(2),
            'Total Interest': parseFloat(loan.total_interest).toFixed(2),
            'Total Payable': parseFloat(loan.total_payable_amount).toFixed(2),
            'Number of Payments': loan.number_of_payments,
            'Payment per 15th': parseFloat(loan.payment_amount_per_15th).toFixed(2),
            'Balance Remaining': parseFloat(loan.balance_remaining).toFixed(2),
            'Created At': new Date(loan.created_at).toLocaleDateString()
        }));

        const excelBuffer = exportDataToExcel(formattedLoans, 'Loans', 'loans.xlsx');

        res.setHeader('Content-Disposition', 'attachment; filename=loans.xlsx');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(excelBuffer);

    } catch (error) {
        console.error('Error exporting loans to Excel:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to record a new payment
app.post('/api/payments', protectRoute, async (req, res) => {
    const { loanId, amountPaid, paymentDate, penalty, newBalance, currentLoanBalance } = req.body;

    // Input validation
    if (!loanId || !amountPaid || !paymentDate || newBalance === undefined || currentLoanBalance === undefined) {
        return res.status(400).json({ error: 'Loan ID, Amount Paid, Payment Date, New Balance, and Current Loan Balance are required.' });
    }

    if (amountPaid <= 0) {
        return res.status(400).json({ error: 'Payment amount must be greater than zero.' });
    }

    try {
        // Update loan balance in Supabase
        const { data: updatedLoan, error: updateError } = await supabase
            .from('loans')
            .update({ balance_remaining: newBalance })
            .eq('id', loanId)
            .select();

        if (updateError) throw updateError;
        if (!updatedLoan || updatedLoan.length === 0) {
            return res.status(404).json({ error: 'Loan not found or could not be updated.' });
        }

        // Insert payment record into Supabase
        const { data: paymentRecord, error: paymentError } = await supabase
            .from('payments')
            .insert([{ 
                loan_id: loanId,
                payment_date: paymentDate,
                amount_paid: amountPaid,
                penalty: penalty,
                new_balance: newBalance
            }])
            .select();

        if (paymentError) throw paymentError;
        res.status(201).json({ data: paymentRecord[0] });

    } catch (error) {
        console.error('Error recording payment:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to get all payments
app.get('/api/payments', protectRoute, async (req, res) => {
    try {
        const { data: payments, error } = await supabase
            .from('payments')
            .select(`
                *,
                loans (member_id, members (full_name))
            `);

        if (error) throw error;

        const formattedPayments = payments.map(payment => ({
            ...payment,
            member_full_name: payment.loans.members.full_name
        }));

        res.status(200).json({ payments: formattedPayments });
    } catch (error) {
        console.error('Error fetching payments:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint to export payments to Excel
app.get('/api/payments/export-excel', protectRoute, async (req, res) => {
    try {
        const { data: payments, error } = await supabase
            .from('payments')
            .select(`
                *,
                loans (member_id, members (full_name))
            `);

        if (error) throw error;

        const formattedPayments = payments.map(payment => ({
            'Loan ID': payment.loan_id,
            'Member Name': payment.loans.members.full_name,
            'Payment Date': new Date(payment.payment_date).toLocaleDateString(),
            'Amount Paid': parseFloat(payment.amount_paid).toFixed(2),
            'Penalty': parseFloat(payment.penalty).toFixed(2),
            'Balance After Payment': parseFloat(payment.new_balance).toFixed(2)
        }));

        const excelBuffer = exportDataToExcel(formattedPayments, 'Payments', 'payments.xlsx');

        res.setHeader('Content-Disposition', 'attachment; filename=payments.xlsx');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(excelBuffer);

    } catch (error) {
        console.error('Error exporting payments to Excel:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// API endpoint for dashboard summary data
app.get('/api/dashboard-summary', protectRoute, async (req, res) => {
    try {
        // Total Members
        const { count: totalMembers, error: membersError } = await supabase
            .from('members')
            .select('id', { count: 'exact' });
        if (membersError) throw membersError;

        // Total Contributions
        const { data: contributionsSum, error: contributionsError } = await supabase
            .from('contributions')
            .select('paid_amount, penalty');
        if (contributionsError) throw contributionsError;
        const totalContributions = contributionsSum.reduce((sum, c) => sum + parseFloat(c.paid_amount), 0);
        const penaltiesCollected = contributionsSum.reduce((sum, c) => sum + parseFloat(c.penalty), 0);

        // Total Loans Released and Current Fund Balance
        const { data: loansData, error: loansError } = await supabase
            .from('loans')
            .select('loan_amount, balance_remaining');
        if (loansError) throw loansError;
        const totalLoansReleased = loansData.reduce((sum, l) => sum + parseFloat(l.loan_amount), 0);
        const currentFundBalance = totalContributions - totalLoansReleased + loansData.reduce((sum, l) => sum + parseFloat(l.balance_remaining), 0); // Simplified calculation

        // Total Money Collected (from payments)
        const { data: paymentsSum, error: paymentsError } = await supabase
            .from('payments')
            .select('amount_paid, penalty');
        if (paymentsError) throw paymentsError;
        const totalMoneyCollected = paymentsSum.reduce((sum, p) => sum + parseFloat(p.amount_paid) + parseFloat(p.penalty), 0); // Including penalties paid

        // Monthly Contributions for Chart
        const { data: monthlyContributionsData, error: monthlyContributionsError } = await supabase
            .from('contributions')
            .select('month, paid_amount');
        if (monthlyContributionsError) throw monthlyContributionsError;

        const monthlyContributionsMap = {};
        monthlyContributionsData.forEach(c => {
            const month = new Date(c.month).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            if (!monthlyContributionsMap[month]) {
                monthlyContributionsMap[month] = 0;
            }
            monthlyContributionsMap[month] += parseFloat(c.paid_amount);
        });
        const sortedMonths = Object.keys(monthlyContributionsMap).sort((a, b) => new Date(a) - new Date(b));
        const monthlyContributionsChart = {
            labels: sortedMonths,
            data: sortedMonths.map(month => monthlyContributionsMap[month])
        };

        // Loans Overview for Chart (Simplified - assuming new loans are 'released' and payments reduce 'collected')
        // For a more accurate 'collected' amount, we'd need to sum actual payments made against loans.
        const { data: loansChartData, error: loansChartError } = await supabase
            .from('loans')
            .select('created_at, loan_amount');
        if (loansChartError) throw loansChartError;

        const { data: paymentsChartData, error: paymentsChartError } = await supabase
            .from('payments')
            .select('payment_date, amount_paid');
        if (paymentsChartError) throw paymentsChartError;

        const loansReleasedMap = {};
        loansChartData.forEach(l => {
            const month = new Date(l.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            if (!loansReleasedMap[month]) {
                loansReleasedMap[month] = 0;
            }
            loansReleasedMap[month] += parseFloat(l.loan_amount);
        });

        const loansCollectedMap = {};
        paymentsChartData.forEach(p => {
            const month = new Date(p.payment_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            if (!loansCollectedMap[month]) {
                loansCollectedMap[month] = 0;
            }
            loansCollectedMap[month] += parseFloat(p.amount_paid);
        });

        const allLoanMonths = [...new Set([...Object.keys(loansReleasedMap), ...Object.keys(loansCollectedMap)])].sort((a, b) => new Date(a) - new Date(b));

        const loansOverviewChart = {
            labels: allLoanMonths,
            released: allLoanMonths.map(month => loansReleasedMap[month] || 0),
            collected: allLoanMonths.map(month => loansCollectedMap[month] || 0)
        };


        res.status(200).json({
            data: {
                totalMembers: totalMembers || 0,
                totalContributions: totalContributions,
                totalLoansReleased: totalLoansReleased,
                totalMoneyCollected: totalMoneyCollected,
                penaltiesCollected: penaltiesCollected,
                currentFundBalance: currentFundBalance,
                monthlyContributions: monthlyContributionsChart,
                loansOverview: loansOverviewChart
            }
        });

    } catch (error) {
        console.error('Error fetching dashboard summary:', error.message);
        res.status(500).json({ error: { message: error.message } });
    }
});

// Generic error handling middleware - MUST be last middleware
app.use((err, req, res, next) => {
    console.error(err.stack); // Log the error stack for debugging
    if (res.headersSent) {
        return next(err);
    }
    res.status(err.statusCode || 500).json({
        error: err.message || 'An unexpected error occurred.'
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
