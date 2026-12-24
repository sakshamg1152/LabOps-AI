import Booking from "../models/booking.model.js";

export const checkBookingAvailability = async ({
    collegeId,
    laboratoryId,
    capacity,
    bookingType,
    seatsRequired,
    startTime,
    endTime,
    session = null
}) => {

    // Find all overlapping approved bookings

    const bookings = await Booking.find({
        collegeId,
        laboratoryId,
        status: "approved",
        startTime: { $lt: endTime },
        endTime: { $gt: startTime }
    })
        .select("bookingType seatsRequired startTime endTime")
        .session(session)
        .lean();

    // Full laboratory booking requires complete availability

    if (bookingType === "full_lab") {
        return bookings.length === 0;
    }

    // Check for an existing full laboratory booking

    const hasFullLabBooking = bookings.some(
        booking => booking.bookingType === "full_lab"
    );

    if (hasFullLabBooking) {
        return false;
    }

    // Sweep Line Algorithm

    const events = [];

    for (const booking of bookings) {

        const start = Math.max(
            booking.startTime.getTime(),
            startTime.getTime()
        );

        const end = Math.min(
            booking.endTime.getTime(),
            endTime.getTime()
        );

        events.push([
            start,
            booking.seatsRequired
        ]);

        events.push([
            end,
            -booking.seatsRequired
        ]);
    }

    events.sort((a, b) => {

        if (a[0] === b[0]) {
            return a[1] - b[1];
        }

        return a[0] - b[0];
    });

    let occupied = 0;
    let maxOccupied = 0;

    for (const event of events) {

        occupied += event[1];

        maxOccupied = Math.max(
            maxOccupied,
            occupied
        );
    }

    return maxOccupied + seatsRequired <= capacity;
};