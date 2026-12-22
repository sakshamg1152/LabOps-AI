import mongoose from "mongoose";

const withTransaction = async (operation) => {

    return await mongoose.connection.transaction(
        async (session) => {
            return await operation(session);
        }
    );

};

export default withTransaction;