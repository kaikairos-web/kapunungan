document.addEventListener('DOMContentLoaded', () => {
    const addMemberForm = document.getElementById('addMemberForm');
    const membersTableBody = document.getElementById('membersTableBody');
    const memberFormMessage = document.getElementById('memberFormMessage');
    const exportMembersToExcelButton = document.getElementById('exportMembersToExcel');

    // Function to fetch and display members
    const fetchMembers = async () => {
        try {
            const token = localStorage.getItem('supabase.auth.token');
            const response = await fetch('/api/members', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const responseData = await response.json();

            if (responseData.error) {
                throw new Error(responseData.error.message);
            }

            const members = responseData.members;

            membersTableBody.innerHTML = '';
            members.forEach(member => {
                const row = membersTableBody.insertRow();
                row.innerHTML = `
                    <td>${member.id}</td>
                    <td>${member.full_name}</td>
                    <td>${member.address || 'N/A'}</td>
                    <td>${member.contact_number || 'N/A'}</td>
                    <td>${member.gender || 'N/A'}</td>
                    <td>${new Date(member.date_registered).toLocaleDateString()}</td>
                    <td>₱${parseFloat(member.monthly_share_amount).toFixed(2)}</td>
                    <td>
                        <button class="btn btn-sm btn-info edit-member" data-id="${member.id}">Edit</button>
                        <button class="btn btn-sm btn-danger delete-member" data-id="${member.id}">Delete</button>
                    </td>
                `;
            });
        } catch (error) {
            console.error('Error fetching members:', error.message);
            memberFormMessage.textContent = `Error fetching members: ${error.message}`;
            memberFormMessage.style.color = 'red';
        }
    };

    // Handle Add Member Form Submission
    addMemberForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const newMember = {
            fullName: document.getElementById('fullName').value,
            address: document.getElementById('address').value,
            contactNumber: document.getElementById('contactNumber').value,
            gender: document.getElementById('gender').value,
            dateRegistered: document.getElementById('dateRegistered').value,
            monthlyShareAmount: parseFloat(document.getElementById('monthlyShareAmount').value)
        };

        try {
            const token = localStorage.getItem('supabase.auth.token');
            const response = await fetch('/api/members', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(newMember),
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Backend Error Response:', errorData);
                throw new Error(errorData.error.message || 'Unknown error occurred.');
            }

            const responseData = await response.json();

            memberFormMessage.textContent = 'Member added successfully!';
            memberFormMessage.style.color = 'green';
            addMemberForm.reset();
            fetchMembers(); // Refresh the list of members
        } catch (error) {
            // Attempt to extract a specific message, otherwise use a generic one
            let errorMessage = 'An unexpected error occurred.';
            if (error && error.message) {
                errorMessage = error.message;
            } else if (error) {
                // If error is not an object with a message, try to stringify it
                errorMessage = JSON.stringify(error);
            }

            memberFormMessage.textContent = `Error adding member: ${errorMessage}`;
            memberFormMessage.style.color = 'red';
            console.error('Error adding member:', error);
        }
    });

    // Initial fetch of members when the page loads
    fetchMembers();

    // Export to Excel functionality (will be implemented in a later step, backend handles the actual export)
    exportMembersToExcelButton.addEventListener('click', async () => {
        try {
            const token = localStorage.getItem('supabase.auth.token');
            const response = await fetch('/api/members/export-excel', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = 'members.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            alert('Members data exported to Excel successfully!');
        } catch (error) {
            console.error('Error exporting members to Excel:', error);
            alert('Failed to export members data to Excel.');
        }
    });
});
