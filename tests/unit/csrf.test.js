const { csrfProtection } = require('../../src/middleware/csrf');
const { AppError } = require('../../src/utils/errors');

function mockReq({ method = 'POST', body = {}, query = {}, headers = {}, contentType = 'application/x-www-form-urlencoded', session = {} } = {}) {
  return {
    method,
    body,
    query,
    session,
    get: (name) => headers[name.toLowerCase()],
    is: (type) => (contentType.includes(type) ? type : false),
  };
}

function mockRes() {
  return { locals: {} };
}

describe('csrfProtection', () => {
  test('GET membuat csrfToken baru dan langsung lanjut', () => {
    const req = mockReq({ method: 'GET' });
    const res = mockRes();
    const next = jest.fn();

    csrfProtection(req, res, next);

    expect(req.session.csrfToken).toMatch(/^[a-f0-9]{64}$/);
    expect(res.locals.csrfToken).toBe(req.session.csrfToken);
    expect(next).toHaveBeenCalledWith();
  });

  test('POST urlencoded menerima token dari body._csrf', () => {
    const token = 'a'.repeat(64);
    const req = mockReq({ body: { _csrf: token }, session: { csrfToken: token } });
    const next = jest.fn();

    csrfProtection(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  test('POST urlencoded menolak token jika hanya dikirim lewat query', () => {
    const token = 'a'.repeat(64);
    const req = mockReq({ query: { _csrf: token }, session: { csrfToken: token } });
    const next = jest.fn();

    csrfProtection(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(AppError));
    expect(next.mock.calls[0][0].status).toBe(403);
  });

  test('POST multipart/form-data menerima token dari query._csrf', () => {
    const token = 'b'.repeat(64);
    const req = mockReq({
      contentType: 'multipart/form-data; boundary=---123',
      query: { _csrf: token },
      session: { csrfToken: token },
    });
    const next = jest.fn();

    csrfProtection(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  test('POST multipart/form-data menolak jika token salah', () => {
    const token = 'b'.repeat(64);
    const req = mockReq({
      contentType: 'multipart/form-data; boundary=---123',
      query: { _csrf: 'c'.repeat(64) },
      session: { csrfToken: token },
    });
    const next = jest.fn();

    csrfProtection(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(AppError));
    expect(next.mock.calls[0][0].status).toBe(403);
  });
});
