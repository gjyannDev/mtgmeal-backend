"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.responseFactory = void 0;
const httpStatusCode_1 = require("../constants/httpStatusCode");
const responseFactory = () => ({
    ok(res, data, message = "Success") {
        const body = {
            success: true,
            message,
            ...(data !== undefined ? { data } : {}),
        };
        return res.status(httpStatusCode_1.OK).json(body);
    },
    created(res, data, message = "Created") {
        const body = {
            success: true,
            message,
            data,
        };
        return res.status(httpStatusCode_1.CREATED).json(body);
    },
    noContent(res) {
        return res.status(httpStatusCode_1.NO_CONTENT).send();
    },
});
exports.responseFactory = responseFactory;
const response = (0, exports.responseFactory)();
exports.default = response;
